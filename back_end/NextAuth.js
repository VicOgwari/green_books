const NextAuth = require("next-auth");
const Providers = require("next-auth/providers");
const CredentialsProvider = ("next-auth/providers/credentials");


module.exports = NextAuth({
  providers: [
    Providers.Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    Providers.Twitter({
      clientId: process.env.TWITTER_CLIENT_ID,
      clientSecret: process.env.TWITTER_CLIENT_SECRET,
    }),
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: "Email", type: "email", placeholder: "Email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const user = { id: 1, name: "User", email: "user@example.com" };
        if (credentials.email === user.email && credentials.password === "password") {
          return user;
        } else {
          return null;
        }
      }
    }),
  ],
  pages: {
    signIn: '/auth/signin',
    signUp: '/auth/signup',
  },
  callbacks: {
    async session(session, user) {
      session.id = user.id;
      return session;
    },
  },
});
