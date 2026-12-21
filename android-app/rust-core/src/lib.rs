use jni::objects::{JClass, JFloatArray, JString};
use jni::sys::{jint, jlong, jstring};
use jni::JNIEnv;
use sha2::{Digest, Sha256};

const APP_ORIGIN: &str = "https://pilihin.raditiaradtia853.workers.dev";
const IN_APP_HOSTS: &[&str] = &[
    "pilihin.raditiaradtia853.workers.dev",
    "lppiungjezhdlenrlket.supabase.co",
];

fn hex_encode(bytes: &[u8]) -> String {
    const HEX: &[u8; 16] = b"0123456789abcdef";
    let mut out = String::with_capacity(bytes.len() * 2);
    for &b in bytes {
        out.push(HEX[(b >> 4) as usize] as char);
        out.push(HEX[(b & 0x0f) as usize] as char);
    }
    out
}

fn generate_nonce_pair_inner() -> String {
    let mut raw_bytes = [0u8; 32];
    if getrandom::getrandom(&mut raw_bytes).is_err() {
        return String::new();
    }
    let raw_nonce = hex_encode(&raw_bytes);
    let digest = Sha256::digest(raw_nonce.as_bytes());
    let hashed_nonce = hex_encode(&digest);
    format!("{raw_nonce}|{hashed_nonce}")
}

fn classify_url_inner(raw: &str) -> &'static str {
    let trimmed = raw.trim();
    if trimmed.starts_with("file://") {
        return "in_app";
    }
    if trimmed.starts_with("timecraft://auth/callback") {
        return "auth_deep_link";
    }
    if let Some(rest) = trimmed.strip_prefix("https://") {
        let authority = rest.split(['/', '?', '#']).next().unwrap_or("");
        let host = authority.split(':').next().unwrap_or("").to_ascii_lowercase();
        if IN_APP_HOSTS.iter().any(|allowed| *allowed == host) {
            return "in_app";
        }
    }
    "external"
}

fn build_web_auth_callback_inner(deep_link: &str) -> String {
    let trimmed = deep_link.trim();
    if !trimmed.starts_with("timecraft://auth/callback") {
        return String::new();
    }
    if let Some(idx) = trimmed.find('?') {
        let query = &trimmed[idx + 1..];
        let query_no_frag = query.split('#').next().unwrap_or("");
        if !query_no_frag.is_empty() {
            return format!("{APP_ORIGIN}/auth/callback?{query_no_frag}");
        }
    }
    format!("{APP_ORIGIN}/auth/callback")
}

fn greeting_for_hour_inner(hour: i32) -> &'static str {
    match hour {
        4..=10 => "Halo! Pagi! 👋",
        11..=14 => "Hai! Siang! 👋",
        15..=18 => "Halo! Sore! 👋",
        _ => "Hai! Santai dulu! 👋",
    }
}

fn clamp01(x: f32) -> f32 {
    x.clamp(0.0, 1.0)
}

fn ease_out_cubic(t: f32) -> f32 {
    let u = 1.0 - clamp01(t);
    1.0 - u * u * u
}

fn ease_out_back(t: f32, overshoot: f32) -> f32 {
    let u = clamp01(t) - 1.0;
    1.0 + (overshoot + 1.0) * u * u * u + overshoot * u * u
}

/// Mesin fisika animasi splash Piko di Rust (tanpa alokasi heap, 60-120fps).
/// Output 10 float:
/// [0] y_offset_norm   : 1.0 (tersembunyi di bawah tepi) -> 0.36 (mengintip) -> -0.10 (lompat) -> 0.0 (mendarat)
/// [1] scale_x         : squash-and-stretch horizontal
/// [2] scale_y         : squash-and-stretch vertikal
/// [3] head_tilt_deg   : kemiringan kepala saat mengintip & menyapa
/// [4] wave_angle_deg  : sudut lambaian tangan kanan menyapa
/// [5] eye_happy       : 1.0 saat mata tersenyum melengkung (^ ^), 0.0 saat mata berbinar terbuka
/// [6] bubble_scale    : skala pop-in balon sapaan kaca
/// [7] leaf_sway_deg   : ayunan daun antena (follow-through)
/// [8] brand_alpha     : transparansi logo TimeCraft
/// [9] sparkle_alpha   : kilau bintang di sekitar Piko
fn compute_splash_frame_inner(elapsed_ms: i64) -> [f32; 10] {
    let t = (elapsed_ms.max(0) as f32) / 1000.0;

    // Fase 1 (0.00s - 0.28s): Piko muncul mengintip dari balik tepi kaca
    // Fase 2 (0.28s - 0.72s): Piko melompat datang ke tengah dengan efek pegas
    // Fase 3 (0.72s+): Piko mendarat kenyal, melambai ceria & menyapa
    let (y_offset, scale_x, scale_y) = if t < 0.28 {
        let p = ease_out_cubic(t / 0.28);
        let y = 1.0 - 0.62 * p; // turun dari 1.0 ke 0.38 (mengintip!)
        let sx = 0.94 + 0.08 * p;
        let sy = 1.06 - 0.08 * p;
        (y, sx, sy)
    } else if t < 0.72 {
        let p = (t - 0.28) / 0.44;
        // Lompatan parabola kecil + spring settle ke 0.0
        let base_y = 0.38 * (1.0 - ease_out_back(p, 1.45));
        let hop = -0.11 * (p * std::f32::consts::PI).sin();
        let y = base_y + hop;
        let stretch = (p * std::f32::consts::PI).sin();
        let sx = 1.0 - 0.07 * stretch;
        let sy = 1.0 + 0.08 * stretch;
        (y, sx, sy)
    } else {
        let settle_t = t - 0.72;
        // Damped spring bounce saat mendarat lalu napas halus
        let damp = (-settle_t * 6.5).exp();
        let bounce = damp * (settle_t * 14.0).sin();
        let breathe = (settle_t * 3.2).sin() * 0.012;
        let y = -bounce.abs() * 0.025 + breathe;
        let sx = 1.0 + bounce * 0.06 - breathe * 0.4;
        let sy = 1.0 - bounce * 0.06 + breathe * 0.5;
        (y, sx, sy)
    };

    // Kemiringan kepala: penasaran saat mengintip, lalu ceria saat melambai
    let head_tilt_deg = if t < 0.32 {
        -7.0 * ease_out_cubic(t / 0.32)
    } else {
        let w = t - 0.32;
        5.5 * (w * 4.4).sin()
    };

    // Lambaian tangan kanan cepat & riang setelah Piko melompat naik
    let wave_angle_deg = if t < 0.38 {
        -22.0
    } else {
        let wt = t - 0.38;
        let ramp = ease_out_cubic(wt / 0.16);
        let swing = (wt * 14.5).sin() * 24.0 + 6.0;
        -22.0 * (1.0 - ramp) + swing * ramp
    };

    // Mata tersenyum melengkung (^ ^) saat menyapa (0.62s - 1.32s)
    let eye_happy = if (0.62..=1.32).contains(&t) {
        1.0
    } else {
        0.0
    };

    // Balon sapaan kaca membal masuk di 0.46s
    let bubble_scale = if t < 0.46 {
        0.0
    } else {
        ease_out_back((t - 0.46) / 0.36, 1.9).max(0.0)
    };

    // Ayunan daun di atas kepala (follow-through)
    let leaf_sway_deg = (t * 6.8 - 0.4).sin() * 11.0;

    // Logo TimeCraft muncul halus
    let brand_alpha = ease_out_cubic((t - 0.22) / 0.36);

    // Kilau bintang muncul saat Piko melompat
    let sparkle_alpha = if t < 0.38 {
        0.0
    } else {
        let pop = ease_out_cubic((t - 0.38) / 0.24);
        pop * (0.72 + 0.28 * ((t - 0.38) * 6.0).sin())
    };

    [
        y_offset,
        scale_x,
        scale_y,
        head_tilt_deg,
        wave_angle_deg,
        eye_happy,
        bubble_scale,
        leaf_sway_deg,
        brand_alpha,
        sparkle_alpha,
    ]
}

fn to_jstring(env: &JNIEnv, value: &str) -> jstring {
    env.new_string(value)
        .map(|s| s.into_raw())
        .unwrap_or(std::ptr::null_mut())
}

#[no_mangle]
pub extern "system" fn Java_dev_timecraft_app_RustBridge_generateGoogleNoncePair<'local>(
    env: JNIEnv<'local>,
    _class: JClass<'local>,
) -> jstring {
    let pair = generate_nonce_pair_inner();
    to_jstring(&env, &pair)
}

#[no_mangle]
pub extern "system" fn Java_dev_timecraft_app_RustBridge_classifyUrl<'local>(
    mut env: JNIEnv<'local>,
    _class: JClass<'local>,
    url: JString<'local>,
) -> jstring {
    let input: String = env
        .get_string(&url)
        .map(String::from)
        .unwrap_or_default();
    let kind = classify_url_inner(&input);
    to_jstring(&env, kind)
}

#[no_mangle]
pub extern "system" fn Java_dev_timecraft_app_RustBridge_buildWebAuthCallback<'local>(
    mut env: JNIEnv<'local>,
    _class: JClass<'local>,
    deep_link: JString<'local>,
) -> jstring {
    let input: String = env
        .get_string(&deep_link)
        .map(String::from)
        .unwrap_or_default();
    let web_url = build_web_auth_callback_inner(&input);
    to_jstring(&env, &web_url)
}

#[no_mangle]
pub extern "system" fn Java_dev_timecraft_app_RustBridge_greetingForHour<'local>(
    env: JNIEnv<'local>,
    _class: JClass<'local>,
    hour: jint,
) -> jstring {
    to_jstring(&env, greeting_for_hour_inner(hour))
}

#[no_mangle]
pub extern "system" fn Java_dev_timecraft_app_RustBridge_computeSplashFrame<'local>(
    env: JNIEnv<'local>,
    _class: JClass<'local>,
    elapsed_ms: jlong,
    out_buffer: JFloatArray<'local>,
) {
    let frame = compute_splash_frame_inner(elapsed_ms);
    let _ = env.set_float_array_region(&out_buffer, 0, &frame);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn generates_valid_nonce_and_sha256_pair() {
        let pair = generate_nonce_pair_inner();
        let parts: Vec<&str> = pair.split('|').collect();
        assert_eq!(parts.len(), 2);
        assert_eq!(parts[0].len(), 64);
        assert_eq!(parts[1].len(), 64);
        let recomputed = hex_encode(&Sha256::digest(parts[0].as_bytes()));
        assert_eq!(parts[1], recomputed);
    }

    #[test]
    fn classifies_urls_strictly() {
        assert_eq!(
            classify_url_inner("https://pilihin.raditiaradtia853.workers.dev/login"),
            "in_app"
        );
        assert_eq!(
            classify_url_inner("https://lppiungjezhdlenrlket.supabase.co/auth/v1/callback"),
            "in_app"
        );
        assert_eq!(
            classify_url_inner("timecraft://auth/callback?code=abc123"),
            "auth_deep_link"
        );
        assert_eq!(classify_url_inner("https://evil.example.com"), "external");
    }

    #[test]
    fn converts_auth_deep_link_to_web_callback() {
        assert_eq!(
            build_web_auth_callback_inner("timecraft://auth/callback?code=xyz&state=1#frag"),
            "https://pilihin.raditiaradtia853.workers.dev/auth/callback?code=xyz&state=1"
        );
        assert_eq!(build_web_auth_callback_inner("https://evil.com/?code=1"), "");
    }

    #[test]
    fn rust_splash_physics_peeks_jumps_and_greets() {
        let start = compute_splash_frame_inner(0);
        assert!((start[0] - 1.0).abs() < 0.01); // hidden below ledge
        assert_eq!(start[6], 0.0); // bubble not popped yet

        let peek = compute_splash_frame_inner(260);
        assert!(peek[0] > 0.30 && peek[0] < 0.50); // peeking!

        let greet = compute_splash_frame_inner(900);
        assert!(greet[0].abs() < 0.08); // landed cleanly
        assert_eq!(greet[5], 1.0); // happy greeting eyes ^ ^
        assert!(greet[6] > 0.95); // speech bubble visible
        assert!(greet[8] > 0.95); // brand visible
    }

    #[test]
    fn greetings_match_local_time() {
        assert_eq!(greeting_for_hour_inner(7), "Halo! Pagi! 👋");
        assert_eq!(greeting_for_hour_inner(13), "Hai! Siang! 👋");
        assert_eq!(greeting_for_hour_inner(16), "Halo! Sore! 👋");
        assert_eq!(greeting_for_hour_inner(22), "Hai! Santai dulu! 👋");
    }
}
