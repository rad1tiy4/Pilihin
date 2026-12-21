use jni::objects::{JClass, JString};
use jni::sys::jstring;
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
            classify_url_inner("file:///android_asset/splash.html"),
            "in_app"
        );
        assert_eq!(
            classify_url_inner("timecraft://auth/callback?code=abc123"),
            "auth_deep_link"
        );
        assert_eq!(classify_url_inner("https://evil.example.com"), "external");
        assert_eq!(
            classify_url_inner("http://pilihin.raditiaradtia853.workers.dev"),
            "external"
        );
    }

    #[test]
    fn converts_auth_deep_link_to_web_callback() {
        assert_eq!(
            build_web_auth_callback_inner("timecraft://auth/callback?code=xyz&state=1#frag"),
            "https://pilihin.raditiaradtia853.workers.dev/auth/callback?code=xyz&state=1"
        );
        assert_eq!(build_web_auth_callback_inner("https://evil.com/?code=1"), "");
    }
}
