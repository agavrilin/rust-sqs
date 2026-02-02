use std::fs;
use std::path::PathBuf;

pub fn get_aws_credentials_path() -> Option<PathBuf> {
    dirs::home_dir().map(|home| home.join(".aws").join("credentials"))
}

pub fn list_profiles() -> Result<Vec<String>, String> {
    let creds_path = get_aws_credentials_path()
        .ok_or_else(|| "Could not determine home directory".to_string())?;

    if !creds_path.exists() {
        return Ok(vec![]);
    }

    let contents = fs::read_to_string(&creds_path)
        .map_err(|e| format!("Failed to read credentials file: {}", e))?;

    let profiles: Vec<String> = contents
        .lines()
        .filter_map(|line| {
            let trimmed = line.trim();
            if trimmed.starts_with('[') && trimmed.ends_with(']') {
                Some(trimmed[1..trimmed.len() - 1].to_string())
            } else {
                None
            }
        })
        .collect();

    Ok(profiles)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_list_profiles_handles_missing_file() {
        // Test runs even if ~/.aws/credentials doesn't exist
        let result = list_profiles();
        assert!(result.is_ok());
    }
}
