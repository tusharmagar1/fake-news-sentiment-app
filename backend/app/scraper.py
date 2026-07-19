import requests
from bs4 import BeautifulSoup

class ScrapeError(Exception):
    pass

def scrape_article(url: str) -> dict:
    try:
        response = requests.get(url, headers={"User-Agent": "Mozilla/5.0"}, timeout=10)
        response.raise_for_status()
    except Exception as e:
        raise ScrapeError(f"Failed to fetch URL: {e}")
        
    soup = BeautifulSoup(response.text, "html.parser")
    
    title = soup.title.string if soup.title else ""
    # A simple heuristic: get text from all paragraph tags
    paragraphs = soup.find_all("p")
    content = " ".join([p.get_text(strip=True) for p in paragraphs if p.get_text(strip=True)])
    
    if not content:
        raise ScrapeError("Could not extract any article content from this URL.")
        
    return {
        "title": title.strip() if title else "",
        "content": content,
        "url": url
    }
