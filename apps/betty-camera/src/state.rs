use bytes::Bytes;
use std::sync::atomic::AtomicBool;
use std::sync::Arc;
use tokio::sync::watch;

#[derive(Clone)]
pub struct CameraState {
    pub frame_rx: watch::Receiver<Option<Bytes>>,
    pub detection_enabled: Arc<AtomicBool>,
}
