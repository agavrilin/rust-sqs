pub mod profiles;
pub mod queue;
pub mod message;
pub mod favorites;

pub use profiles::list_aws_profiles;
pub use queue::{list_queues, get_queue_attributes};
pub use message::receive_messages;
pub use favorites::{load_favorites, save_favorite_queue, remove_favorite};
