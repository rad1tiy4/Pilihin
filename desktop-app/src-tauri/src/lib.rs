use serde::{Deserialize, Serialize};
use std::fs;
use std::io::{Read, Write};
use std::net::TcpListener;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant};
use tauri::webview::PageLoadEvent;
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent};
use tauri_plugin_opener::OpenerExt;
use url::Url;

const APP_URL: &str = "https://pilihin.raditiaradtia853.workers.dev";
const OAUTH_LOOPBACK_ADDR: &str = "127.0.0.1:41923";
const MIN_SPLASH_MS: u64 = 1850;
const MAX_SPLASH_MS: u64 = 6500;

const ALLOWED_IN_APP_HOSTS: &[&str] = &[
    "pilihin.raditiaradtia853.workers.dev",
    "lppiungjezhdlenrlket.supabase.co",
];

static OAUTH_SERVER_ACTIVE: AtomicBool = AtomicBool::new(false);

const DESKTOP_INIT_SCRIPT: &str = r#"
(function () {
  window.__TIMECRAFT_DESKTOP__ = {
    isDesktopApp: true,
    getOAuthCallbackUrl: function () {
      return "http://127.0.0.1:41923/auth/callback";
    },
    startGoogleOAuth: function (authUrl) {
      if (window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke) {
        return window.__TAURI__.core.invoke("start_google_oauth", { authUrl: authUrl });
      }
      return Promise.reject(new Error("Desktop bridge belum siap."));
    }
  };
  window.addEventListener("keydown", function (e) {
    if (e.key === "F5" || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "r")) {
      e.preventDefault();
      window.location.reload();
    }
  });
})();
"#;

#[derive(Debug, Clone, Serialize, Deserialize)]
struct WindowState {
    width: f64,
    height: f64,
    maximized: bool,
}

impl Default for WindowState {
    fn default() -> Self {
        Self {
            width: 1220.0,
            height: 820.0,
            maximized: false,
        }
    }
}

fn state_file_path(app: &AppHandle) -> Option<PathBuf> {
    let dir = app.path().app_data_dir().ok()?;
    let _ = fs::create_dir_all(&dir);
    Some(dir.join("window-state.json"))
}

fn load_window_state(app: &AppHandle) -> WindowState {
    let Some(path) = state_file_path(app) else {
        return WindowState::default();
    };
    let Ok(raw) = fs::read_to_string(path) else {
        return WindowState::default();
    };
    let Ok(parsed) = serde_json::from_str::<WindowState>(&raw) else {
        return WindowState::default();
    };
    if parsed.width >= 380.0 && parsed.height >= 560.0 {
        parsed
    } else {
        WindowState::default()
    }
}

fn save_window_state(app: &AppHandle, width: f64, height: f64, maximized: bool) {
    if width < 380.0 || height < 560.0 {
        return;
    }
    if let Some(path) = state_file_path(app) {
        let state = WindowState {
            width,
            height,
            maximized,
        };
        if let Ok(json) = serde_json::to_string_pretty(&state) {
            let _ = fs::write(path, json);
        }
    }
}

fn is_allowed_in_app(url: &Url) -> bool {
    match url.scheme() {
        "tauri" => true,
        "http" => url.host_str() == Some("tauri.localhost"),
        "https" => url
            .host_str()
            .map(|h| {
                let lower = h.to_ascii_lowercase();
                ALLOWED_IN_APP_HOSTS.iter().any(|allowed| *allowed == lower)
            })
            .unwrap_or(false),
        _ => false,
    }
}

fn is_valid_oauth_start_url(raw: &str) -> bool {
    let Ok(parsed) = Url::parse(raw) else {
        return false;
    };
    if parsed.scheme() != "https" {
        return false;
    }
    matches!(
        parsed.host_str().map(|h| h.to_ascii_lowercase()).as_deref(),
        Some("lppiungjezhdlenrlket.supabase.co") | Some("accounts.google.com")
    )
}

fn extract_callback_query(http_request: &str) -> Option<String> {
    let first_line = http_request.lines().next()?;
    let target = first_line.split_whitespace().nth(1)?;
    if !target.starts_with("/auth/callback") {
        return None;
    }
    let query = target.split_once('?').map(|(_, q)| q).unwrap_or("");
    Some(query.to_string())
}

fn build_success_html() -> &'static str {
    "<!doctype html><html lang=\"id\"><head><meta charset=\"utf-8\"/><title>Masuk Berhasil — TimeCraft</title>\
    <style>*{box-sizing:border-box;margin:0}body{min-height:100vh;display:grid;place-items:center;\
    font-family:'Segoe UI',system-ui,sans-serif;color:#fff;\
    background:linear-gradient(155deg,#1d6470,#102e37);text-align:center;padding:24px}\
    .card{max-width:380px;padding:28px 24px;border-radius:24px;background:rgba(255,255,255,.14);\
    border:1px solid rgba(255,255,255,.28);backdrop-filter:blur(16px)}\
    h1{font-size:1.35rem;margin-bottom:8px}p{font-size:.92rem;opacity:.88;line-height:1.55}</style></head>\
    <body><div class=\"card\"><h1>Berhasil masuk!</h1>\
    <p>Kamu langsung diarahkan kembali ke aplikasi desktop <strong>TimeCraft</strong>. Tab ini boleh ditutup.</p>\
    </div><script>setTimeout(function(){window.close()},900)</script></body></html>"
}

fn reveal_main_window(app: &AppHandle) {
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.unminimize();
        let _ = main.show();
        let _ = main.set_focus();
    }
    if let Some(splash) = app.get_webview_window("splash") {
        let _ = splash.close();
    }
}

#[tauri::command]
fn start_google_oauth(app: AppHandle, auth_url: String) -> Result<(), String> {
    if !is_valid_oauth_start_url(&auth_url) {
        return Err("URL autentikasi Google tidak valid.".to_string());
    }

    if OAUTH_SERVER_ACTIVE
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .is_err()
    {
        // Server sudah siap; cukup buka URL autentikasi
        app.opener()
            .open_url(&auth_url, None::<&str>)
            .map_err(|e| format!("Gagal membuka browser autentikasi: {e}"))?;
        return Ok(());
    }

    let listener = match TcpListener::bind(OAUTH_LOOPBACK_ADDR) {
        Ok(l) => l,
        Err(e) => {
            OAUTH_SERVER_ACTIVE.store(false, Ordering::SeqCst);
            return Err(format!("Port callback lokal sedang dipakai: {e}"));
        }
    };

    if let Err(e) = listener.set_nonblocking(true) {
        OAUTH_SERVER_ACTIVE.store(false, Ordering::SeqCst);
        return Err(format!("Gagal mengatur callback lokal: {e}"));
    }

    if let Err(e) = app.opener().open_url(&auth_url, None::<&str>) {
        OAUTH_SERVER_ACTIVE.store(false, Ordering::SeqCst);
        return Err(format!("Gagal membuka halaman pilih akun Google: {e}"));
    }

    let app_handle = app.clone();
    std::thread::spawn(move || {
        let deadline = Instant::now() + Duration::from_secs(180);
        let mut completed = false;

        while Instant::now() < deadline {
            match listener.accept() {
                Ok((mut stream, _)) => {
                    let _ = stream.set_read_timeout(Some(Duration::from_secs(3)));
                    let mut buf = [0u8; 4096];
                    let bytes_read = stream.read(&mut buf).unwrap_or(0);
                    let req = String::from_utf8_lossy(&buf[..bytes_read]);

                    if let Some(query) = extract_callback_query(&req) {
                        let body = build_success_html();
                        let response = format!(
                            "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                            body.len(),
                            body
                        );
                        let _ = stream.write_all(response.as_bytes());
                        let _ = stream.flush();

                        let target = if query.is_empty() {
                            format!("{APP_URL}/auth/callback")
                        } else {
                            format!("{APP_URL}/auth/callback?{query}")
                        };

                        if let Ok(parsed) = Url::parse(&target) {
                            if let Some(main) = app_handle.get_webview_window("main") {
                                let _ = main.navigate(parsed);
                                let _ = main.unminimize();
                                let _ = main.show();
                                let _ = main.set_focus();
                            }
                        }
                        completed = true;
                        break;
                    } else {
                        let _ = stream.write_all(
                            b"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n",
                        );
                    }
                }
                Err(ref e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                    std::thread::sleep(Duration::from_millis(80));
                }
                Err(_) => break,
            }
        }

        OAUTH_SERVER_ACTIVE.store(false, Ordering::SeqCst);

        if !completed {
            if let Some(main) = app_handle.get_webview_window("main") {
                let _ = main.eval(
                    "window.__onTimeCraftGoogleError && window.__onTimeCraftGoogleError('cancelled', 'Waktu login Google habis. Coba klik lagi ya.');",
                );
            }
        }
    });

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            reveal_main_window(app);
        }))
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![start_google_oauth])
        .setup(|app| {
            let handle = app.handle().clone();
            let saved = load_window_state(&handle);

            // 1. Splash screen lokal (0ms) menampilkan animasi editorial Jam Pasir TimeCraft
            let _splash = WebviewWindowBuilder::new(
                app,
                "splash",
                WebviewUrl::App("splash.html".into()),
            )
            .title("TimeCraft")
            .inner_size(460.0, 340.0)
            .decorations(false)
            .resizable(false)
            .center()
            .always_on_top(true)
            .visible(true)
            .build()?;

            let page_ready = Arc::new(AtomicBool::new(false));
            let page_ready_for_load = Arc::clone(&page_ready);
            let nav_handle = handle.clone();
            let app_url: Url = APP_URL.parse().expect("valid app url");

            // 2. Jendela utama memuat TimeCraft di latar belakang sambil splash Piko berjalan
            let main_window = WebviewWindowBuilder::new(
                app,
                "main",
                WebviewUrl::External(app_url),
            )
            .title("TimeCraft — Jadwal harian")
            .inner_size(saved.width, saved.height)
            .min_inner_size(380.0, 580.0)
            .center()
            .visible(false)
            .initialization_script(DESKTOP_INIT_SCRIPT)
            .on_navigation(move |url| {
                if is_allowed_in_app(url) {
                    true
                } else {
                    let _ = nav_handle.opener().open_url(url.as_str(), None::<&str>);
                    false
                }
            })
            .on_page_load(move |_window, payload| {
                if matches!(payload.event(), PageLoadEvent::Finished) {
                    page_ready_for_load.store(true, Ordering::SeqCst);
                }
            })
            .build()?;

            if saved.maximized {
                let _ = main_window.maximize();
            }

            let state_handle = handle.clone();
            let win_for_events = main_window.clone();
            main_window.on_window_event(move |event| {
                if matches!(event, WindowEvent::CloseRequested { .. }) {
                    let maximized = win_for_events.is_maximized().unwrap_or(false);
                    if let (Ok(size), Ok(scale)) = (
                        win_for_events.inner_size(),
                        win_for_events.scale_factor(),
                    ) {
                        let scale = if scale > 0.0 { scale } else { 1.0 };
                        save_window_state(
                            &state_handle,
                            size.width as f64 / scale,
                            size.height as f64 / scale,
                            maximized,
                        );
                    }
                }
            });

            // 3. Koordinator transisi splash -> main window (tunggu minimal animasi Piko + halaman siap)
            let reveal_handle = handle.clone();
            std::thread::spawn(move || {
                let start = Instant::now();
                let min_duration = Duration::from_millis(MIN_SPLASH_MS);
                let max_duration = Duration::from_millis(MAX_SPLASH_MS);

                loop {
                    let elapsed = start.elapsed();
                    if elapsed >= max_duration
                        || (elapsed >= min_duration && page_ready.load(Ordering::SeqCst))
                    {
                        break;
                    }
                    std::thread::sleep(Duration::from_millis(45));
                }

                let handle_ui = reveal_handle.clone();
                let _ = reveal_handle.run_on_main_thread(move || {
                    reveal_main_window(&handle_ui);
                });
            });

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running TimeCraft desktop application");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_allowed_in_app_hosts() {
        assert!(is_allowed_in_app(
            &Url::parse("https://pilihin.raditiaradtia853.workers.dev/login").unwrap()
        ));
        assert!(is_allowed_in_app(
            &Url::parse("https://lppiungjezhdlenrlket.supabase.co/auth/v1/token").unwrap()
        ));
        assert!(!is_allowed_in_app(
            &Url::parse("https://github.com/rad1tiy4/Pilihin").unwrap()
        ));
    }

    #[test]
    fn validates_oauth_start_urls() {
        assert!(is_valid_oauth_start_url(
            "https://lppiungjezhdlenrlket.supabase.co/auth/v1/authorize?provider=google"
        ));
        assert!(!is_valid_oauth_start_url("http://evil.example.com"));
        assert!(!is_valid_oauth_start_url("javascript:alert(1)"));
    }

    #[test]
    fn extracts_callback_query_cleanly() {
        let req = "GET /auth/callback?code=abc123&state=xyz HTTP/1.1\r\nHost: 127.0.0.1:41923\r\n";
        assert_eq!(
            extract_callback_query(req).as_deref(),
            Some("code=abc123&state=xyz")
        );
        let bad = "GET /favicon.ico HTTP/1.1\r\nHost: 127.0.0.1:41923\r\n";
        assert_eq!(extract_callback_query(bad), None);
    }
}
