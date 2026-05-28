from urllib.parse import urlparse
import re

def extract_domain(url: str) -> str:
    try:
        parsed = urlparse(url)
        # Handle cases where scheme is missing
        if not parsed.scheme:
            parsed = urlparse(f"http://{url}")
        return parsed.netloc or ""
    except Exception:
        return ""

def check_heuristics(url: str) -> tuple[float, list[str]]:
    flags = []
    score = 0.0
    
    # 1. Check for IP address in place of domain
    domain = extract_domain(url)
    ip_pattern = r"^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$"
    if re.match(ip_pattern, domain):
        flags.append("IP_ADDRESS_DOMAIN")
        score += 0.4
        
    # 2. Check for suspicious length
    if len(url) > 75:
        flags.append("LONG_URL")
        score += 0.2
        
    # 3. Check for "@" symbol
    if "@" in url:
        flags.append("AT_SYMBOL_EXISTS")
        score += 0.3
        
    # 4. Check for multiple subdomains
    subdomains = domain.split(".")
    if len(subdomains) > 4:
        flags.append("EXCESSIVE_SUBDOMAINS")
        score += 0.2
        
    # Normalize score between 0.0 and 1.0
    score = min(score, 1.0)
    
    return score, flags
