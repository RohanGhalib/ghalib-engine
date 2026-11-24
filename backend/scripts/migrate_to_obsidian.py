import httpx
import json
import re
from pathlib import Path

url = 'https://zokybnrsueaugirfubhb.supabase.co/rest/v1'
key = 'sb_publishable_ZB_BirOsnmD0-DYsUO4rCA_kO2u24Dm'
headers = {'apikey': key, 'Authorization': f'Bearer {key}'}

# 1. Fetch and convert articles
articles_resp = httpx.get(f'{url}/articles?select=*', headers=headers, timeout=10.0)
articles = articles_resp.json()
print(f'Fetched {len(articles)} articles from Supabase.')

out_articles = Path(r'e:\Coding Practices\portfolio\content\articles')
out_articles.mkdir(parents=True, exist_ok=True)

for a in articles:
    aid = a.get('id')
    title = (a.get('title') or '').strip()
    desc = (a.get('description') or '').replace('\n', ' ').strip()
    pub = a.get('published_at', '')
    spotify_id = a.get('spotify_track_id')
    audio_url = a.get('audio_url')
    content = a.get('content_markdown') or a.get('content') or ''
    stickers = a.get('stickers_json') or []
    
    # Check if Urdu
    has_urdu = bool(re.search(r'[\u0600-\u06FF]', content + title))
    
    fm_lines = [
        '---',
        f'id: "{aid}"',
        f'title: "{title}"',
        f'description: "{desc}"',
        f'published_at: "{pub}"',
        f'spotify_track_id: {json.dumps(spotify_id)}',
        f'audio_url: {json.dumps(audio_url)}',
        f'is_urdu: {str(has_urdu).lower()}',
        'tags: []',
        f'stickers: {json.dumps(stickers)}',
        '---',
        ''
    ]
    
    body = content.strip()
    md_content = '\n'.join(fm_lines) + '\n' + body + '\n'
    
    with open(out_articles / f'{aid}.md', 'w', encoding='utf-8') as f:
        f.write(md_content)
    print(f'Created Obsidian article note: {aid}.md')

# Also migrate the mock articles that weren't in DB
mock_articles_file = Path(r'e:\Coding Practices\portfolio\content\articles.json')
if mock_articles_file.exists():
    with open(mock_articles_file, 'r', encoding='utf-8') as f:
        m_articles = json.load(f)
    for ma in m_articles:
        maid = ma.get('id')
        target_file = out_articles / f'{maid}.md'
        if not target_file.exists():
            title = ma.get('title', '')
            desc = ma.get('description', '')
            pub = ma.get('published_at', '')
            body = ma.get('content', '')
            has_urdu = bool(re.search(r'[\u0600-\u06FF]', body + title))
            fm_lines = [
                '---',
                f'id: "{maid}"',
                f'title: "{title}"',
                f'description: "{desc}"',
                f'published_at: "{pub}"',
                'spotify_track_id: null',
                'audio_url: null',
                f'is_urdu: {str(has_urdu).lower()}',
                'tags: ["design", "craft"]',
                '---',
                ''
            ]
            with open(target_file, 'w', encoding='utf-8') as f:
                f.write('\n'.join(fm_lines) + '\n' + body.strip() + '\n')
            print(f'Migrated mock article to Obsidian: {maid}.md')

# 2. Fetch and convert projects into Obsidian notes
out_projects = Path(r'e:\Coding Practices\portfolio\content\projects')
out_projects.mkdir(parents=True, exist_ok=True)

projects_resp = httpx.get(f'{url}/projects?select=*', headers=headers, timeout=10.0)
db_projects = projects_resp.json()
print(f'Fetched {len(db_projects)} projects from Supabase.')

all_projects = []
# Load existing projects from projects.json
mock_projects_file = Path(r'e:\Coding Practices\portfolio\content\projects.json')
if mock_projects_file.exists():
    with open(mock_projects_file, 'r', encoding='utf-8') as f:
        all_projects = json.load(f)

# Merge DB projects into all_projects list if not present
existing_ids = {p.get('id') for p in all_projects}
for dp in db_projects:
    dpid = dp.get('id')
    if dpid not in existing_ids:
        all_projects.append({
            'id': dpid,
            'title': dp.get('title'),
            'description': dp.get('description') or '',
            'url': dp.get('url') or '#',
            'tags': dp.get('tags') or [],
            'bgClass': dp.get('bg_class') or 'cherry-bg',
            'accentColor': dp.get('accent_color') or '#810100'
        })

for p in all_projects:
    pid = p.get('id')
    title = p.get('title')
    desc = p.get('description', '')
    p_url = p.get('url', '#')
    tags = p.get('tags', [])
    bg_class = p.get('bgClass') or p.get('bg_class') or 'noir-bg'
    accent = p.get('accentColor') or p.get('accent_color') or '#810100'
    
    fm_lines = [
        '---',
        f'id: "{pid}"',
        f'title: "{title}"',
        f'description: "{desc}"',
        f'url: "{p_url}"',
        f'tags: {json.dumps(tags)}',
        f'bg_class: "{bg_class}"',
        f'accent_color: "{accent}"',
        'featured: true',
        '---',
        ''
    ]
    
    body = f"# {title}\n\n{desc}\n\n- **Live URL:** [{p_url}]({p_url})\n- **Technologies:** {', '.join(tags)}"
    with open(out_projects / f'{pid}.md', 'w', encoding='utf-8') as f:
        f.write('\n'.join(fm_lines) + '\n' + body + '\n')
    print(f'Created Obsidian project note: {pid}.md')

print('Obsidian migration completed successfully!')
