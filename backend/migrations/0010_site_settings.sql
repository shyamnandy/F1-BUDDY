-- Site-wide settings the admin changes from the Admin page; every visitor sees them. One row only (id is always
-- true). logo is the in-page car: 'side' (the chrome side view, the default) or 'front' (the chrome front view).
CREATE TABLE site_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  logo text NOT NULL DEFAULT 'side' CHECK (logo IN ('side', 'front')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO site_settings DEFAULT VALUES;
