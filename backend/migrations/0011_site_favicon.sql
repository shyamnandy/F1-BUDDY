-- The browser-tab icon, set by the admin apart from the in-page logo: 'orange' (the black front-view car on its
-- orange square, the default), or the chrome 'side' or 'front' car on a transparent square.
ALTER TABLE site_settings
  ADD COLUMN favicon text NOT NULL DEFAULT 'orange' CHECK (favicon IN ('orange', 'side', 'front'));
