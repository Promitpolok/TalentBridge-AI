require("dotenv").config();

const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

// Validate required environment variables.
if (!supabaseUrl || !supabaseKey || !supabaseSecretKey) {
  throw new Error(
    "Missing Supabase environment variables. Check your .env file.",
  );
}

// Public client for normal Supabase operations.
// Database access remains controlled by Supabase RLS policies.
const supabase = createClient(supabaseUrl, supabaseKey);

// Administrative client for trusted server-side operations only.
// Never expose this client or its secret key to the browser.
const supabaseAdmin = createClient(supabaseUrl, supabaseSecretKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
});

// Creates a client using the logged-in user's access token.
// Use this for authenticated operations that should respect user-level RLS.
function createUserSupabase(accessToken) {
  if (!accessToken) {
    throw new Error("User access token is required.");
  }

  return createClient(supabaseUrl, supabaseKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

module.exports = {
  supabase,
  supabaseAdmin,
  createUserSupabase,
};
