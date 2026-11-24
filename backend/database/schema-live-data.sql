-- ==============================================================================
-- CLEAN RESTRUCTURED SUPABASE SCHEMA (LIVE DATA ONLY)
-- Portfolio of Muhammad Rohan Ghalib
--
-- Note: Permanent content (Articles, Projects, Bookshelf, Pages, Themes) 
-- is now 100% Git-Ops driven via Obsidian Markdown and structured JSON.
-- This database schema is solely responsible for LIVE user interactions.
-- ==============================================================================

-- 1. MESSAGES & FEEDBACK (Contact form submissions from readers)
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message TEXT NOT NULL,
    email TEXT,
    article_id TEXT, -- Optional: links feedback to a specific essay
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. ARTICLE COMMENTS (Reader discussions under Obsidian essays)
CREATE TABLE IF NOT EXISTS public.comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    article_id TEXT NOT NULL, -- Corresponds to Obsidian article id (e.g. 'known-by-many')
    author_name TEXT NOT NULL DEFAULT 'Anonymous Reader',
    email TEXT,
    comment_text TEXT NOT NULL,
    is_approved BOOLEAN DEFAULT FALSE, -- Moderation flag (set to true via Telegram bot or admin token)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. ARTICLE REACTIONS & VIEWS (Optional live interaction counter)
CREATE TABLE IF NOT EXISTS public.reactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    article_id TEXT NOT NULL,
    reaction_type TEXT NOT NULL DEFAULT 'clap', -- 'clap', 'heart', 'bookmark'
    count INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. SPOTIFY LAST PLAYED CACHE (Fallback state when player is offline)
CREATE TABLE IF NOT EXISTS public.settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- INDEXES FOR FAST QUERYING
-- ------------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_comments_article ON public.comments(article_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_approved ON public.comments(is_approved);
CREATE INDEX IF NOT EXISTS idx_messages_created ON public.messages(created_at DESC);

-- ------------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

-- Messages: Public can insert (send message), only service role / authenticated can read
CREATE POLICY "Public can submit contact messages"
    ON public.messages FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);

CREATE POLICY "Service role can view messages"
    ON public.messages FOR SELECT
    TO service_role
    USING (true);

-- Comments: Public can submit comments, public can ONLY read approved comments
CREATE POLICY "Public can view approved comments"
    ON public.comments FOR SELECT
    TO anon, authenticated
    USING (is_approved = true);

CREATE POLICY "Public can post comments"
    ON public.comments FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);

-- Reactions: Public can view and record reactions
CREATE POLICY "Public can view reactions"
    ON public.reactions FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Public can post reactions"
    ON public.reactions FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);

-- Settings: Public can read settings (e.g. last_played_song), service role can write
CREATE POLICY "Public can read settings"
    ON public.settings FOR SELECT
    TO anon, authenticated
    USING (true);
