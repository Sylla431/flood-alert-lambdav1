import { GoogleAuth } from "google-auth-library";

function json(res, status, body) {
  res.status(status).setHeader("Content-Type", "application/json");
  res.send(JSON.stringify(body));
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return json(res, 405, {
      error: "Method not allowed",
      message: "Use POST",
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const tokens = body.tokens || (body.token ? [body.token] : []);

    if (!Array.isArray(tokens) || tokens.length === 0) {
      return json(res, 400, {
        error: "No tokens provided",
        message: "Either 'token' or 'tokens' field is required",
      });
    }

    const serviceAccount = {
      project_id: process.env.FIREBASE_PROJECT_ID,
      client_email: process.env.FIREBASE_CLIENT_EMAIL,
      private_key: (process.env.FIREBASE_PRIVATE_KEY || "").replace(/\\n/g, "\n"),
    };

    if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
      return json(res, 500, {
        error: "Missing Firebase credentials",
        message:
          "Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY in Vercel env vars",
      });
    }

    const auth = new GoogleAuth({
      credentials: serviceAccount,
      scopes: ["https://www.googleapis.com/auth/firebase.messaging"],
    });
    const client = await auth.getClient();
    const accessToken = await client.getAccessToken();
    const bearerToken = typeof accessToken === "string" ? accessToken : accessToken?.token;

    if (!bearerToken) {
      return json(res, 500, {
        error: "Unable to generate access token",
      });
    }

    const fcmUrl = `https://fcm.googleapis.com/v1/projects/${serviceAccount.project_id}/messages:send`;
    const results = [];
    let successCount = 0;
    let errorCount = 0;

    for (const fcmToken of tokens) {
      try {
        const payload = {
          message: {
            token: fcmToken,
            notification: {
              title: body.title || "Hello from Vercel",
              body: body.body || "Test FCM via HTTP v1",
            },
            data: body.data || {},
          },
        };

        const response = await fetch(fcmUrl, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${bearerToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });

        const responseData = await response.json();
        results.push({
          token: `${String(fcmToken).substring(0, 10)}...`,
          status: response.status,
          success: response.ok,
          data: responseData,
        });

        if (response.ok) successCount++;
        else errorCount++;
      } catch (tokenError) {
        results.push({
          token: `${String(fcmToken).substring(0, 10)}...`,
          status: 500,
          success: false,
          error: tokenError?.message || "Unknown token error",
        });
        errorCount++;
      }
    }

    return json(res, errorCount === 0 ? 200 : 207, {
      success: successCount > 0,
      totalTokens: tokens.length,
      successCount,
      errorCount,
      results,
      message: `Sent to ${successCount}/${tokens.length} tokens successfully`,
    });
  } catch (error) {
    return json(res, 500, {
      error: error?.message || "Unknown error",
      message: "Internal server error",
    });
  }
}

