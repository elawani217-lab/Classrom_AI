import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import cookieSession from "cookie-session";
import { google } from "googleapis";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(
    cookieSession({
      name: "session",
      keys: [process.env.COOKIE_SECRET || "default-secret"],
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      secure: true,
      sameSite: "none",
      httpOnly: true,
    })
  );

  const getRedirectUri = (req: express.Request) => {
    const appUrl = process.env.APP_URL || `${req.protocol}://${req.get("host")}`;
    return `${appUrl.replace(/\/$/, "")}/auth/google/callback`;
  };

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );

  // API routes
  app.get("/api/auth/google/url", (req, res) => {
    const redirectUri = getRedirectUri(req);
    const url = oauth2Client.generateAuthUrl({
      access_type: "offline",
      scope: ["https://www.googleapis.com/auth/drive.readonly", "https://www.googleapis.com/auth/userinfo.profile"],
      prompt: "consent",
      redirect_uri: redirectUri,
    });
    res.json({ url });
  });

  app.get("/auth/google/callback", async (req, res) => {
    const { code } = req.query;
    const redirectUri = getRedirectUri(req);
    try {
      const { tokens } = await oauth2Client.getToken({
        code: code as string,
        redirect_uri: redirectUri,
      });
      req.session!.tokens = tokens;
      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
                window.close();
              } else {
                window.location.href = '/';
              }
            </script>
            <p>Authentication successful. This window should close automatically.</p>
          </body>
        </html>
      `);
    } catch (error) {
      console.error("Error exchanging code for tokens", error);
      res.status(500).send("Authentication failed");
    }
  });

  app.get("/api/drive/files", async (req, res) => {
    if (!req.session?.tokens) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    oauth2Client.setCredentials(req.session.tokens);
    const drive = google.drive({ version: "v3", auth: oauth2Client });
    try {
      const response = await drive.files.list({
        pageSize: 20,
        fields: "nextPageToken, files(id, name, mimeType)",
        q: "mimeType != 'application/vnd.google-apps.folder'",
      });
      res.json(response.data.files);
    } catch (error) {
      console.error("Error listing files", error);
      res.status(500).json({ error: "Failed to list files" });
    }
  });

  app.get("/api/drive/file/:id", async (req, res) => {
    if (!req.session?.tokens) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    oauth2Client.setCredentials(req.session.tokens);
    const drive = google.drive({ version: "v3", auth: oauth2Client });
    try {
      const fileId = req.params.id;
      const fileMetadata = await drive.files.get({ fileId, fields: "name, mimeType" });
      
      let content;
      if (fileMetadata.data.mimeType?.startsWith("application/vnd.google-apps.")) {
        // Export Google Docs/Sheets/Slides
        const exportMimeType = fileMetadata.data.mimeType === "application/vnd.google-apps.spreadsheet" 
          ? "text/csv" 
          : "text/plain";
        const response = await drive.files.export({ fileId, mimeType: exportMimeType }, { responseType: "text" });
        content = response.data;
      } else {
        // Download binary files
        const response = await drive.files.get({ fileId, alt: "media" }, { responseType: "arraybuffer" });
        content = Buffer.from(response.data as ArrayBuffer).toString("base64");
      }
      
      res.json({ 
        name: fileMetadata.data.name, 
        mimeType: fileMetadata.data.mimeType,
        content 
      });
    } catch (error) {
      console.error("Error getting file", error);
      res.status(500).json({ error: "Failed to get file" });
    }
  });

  app.get("/api/auth/status", (req, res) => {
    res.json({ isAuthenticated: !!req.session?.tokens });
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session = null;
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
