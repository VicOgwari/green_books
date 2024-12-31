const express = require("express");
const passport = require("passport");
const TwitterStrategy = require("passport-twitter").Strategy;
const cookieSession = require("cookie-session");
require("dotenv").config();

const app = express();

// Set up cookie session
app.use(cookieSession({
  maxAge: 24 * 60 * 60 * 1000, // 24 hours
  keys: [process.env.COOKIE_KEY]
}));

// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// Configure Passport to use Twitter strategy
passport.use(new TwitterStrategy({
  consumerKey: process.env.TWITTER_CONSUMER_KEY,
  consumerSecret: process.env.TWITTER_CONSUMER_SECRET,
  callbackURL: "/auth/twitter/callback",
  includeEmail: true // Optional: get the user's email
}, (token, tokenSecret, profile, done) => {
  // Here you can save the user profile to your database if needed
  return done(null, profile);
}));

// Serialize user
passport.serializeUser((user, done) => {
  done(null, user);
});

// Deserialize user
passport.deserializeUser((user, done) => {
  done(null, user);
});

// Authentication routes
app.get("/auth/twitter", passport.authenticate("twitter"));

app.get("/auth/twitter/callback", passport.authenticate("twitter", {
  failureRedirect: "/login"
}), (req, res) => {
  // Successful authentication, redirect home or to your app.
  res.redirect("/");
});

app.get("/", (req, res) => {
  if (req.isAuthenticated()) {
    res.send(`<h1>Hello ${req.user.displayName}</h1><a href="/logout">Logout</a>`);
  } else {
    res.send('<h1>Welcome!</h1><a href="/auth/twitter">Login with Twitter</a>');
  }
});

app.get("/logout", (req, res) => {
  req.logout();
  res.redirect("/");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
