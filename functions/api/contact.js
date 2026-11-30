// Cloudflare Pages Function: POST /api/contact
// Bind optional environment variables in Cloudflare Pages -> Settings -> Environment Variables:
//   RESEND_API_KEY   (optional: forwards demo requests to contact.lagouttech@gmail.com via Resend)
//   FORMSPREE_URL    (optional: forwards JSON payload to your Formspree endpoint)
//   LEADS_KV         (optional: Cloudflare KV namespace binding to persist submissions)

export async function onRequestPost(context) {
  const headers = { "Content-Type": "application/json" };

  try {
    const body = await context.request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim();
    const message = String(body.message || "").trim();
    const honeypot = String(body.company_url || "").trim();

    // Silently accept bot submissions caught by honeypot
    if (honeypot) {
      return new Response(
        JSON.stringify({ ok: true, message: "Request received. We will reply within one business day." }),
        { status: 200, headers }
      );
    }

    if (!name || name.length > 120) {
      return new Response(JSON.stringify({ error: "Please provide your name." }), { status: 400, headers });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(JSON.stringify({ error: "Please provide a valid email address." }), { status: 400, headers });
    }
    if (!message || message.length > 3000) {
      return new Response(JSON.stringify({ error: "Please enter a short message (under 3000 characters)." }), { status: 400, headers });
    }

    const record = {
      type: "demo_request",
      name,
      email,
      message,
      submittedAt: new Date().toISOString()
    };

    // Option A: Store in Cloudflare KV if bound
    if (context.env.LEADS_KV) {
      await context.env.LEADS_KV.put(`contact:${Date.now()}:${email}`, JSON.stringify(record));
    }

    // Option B: Forward to Formspree if configured
    if (context.env.FORMSPREE_URL) {
      const fsRes = await fetch(context.env.FORMSPREE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(record)
      });
      if (!fsRes.ok) {
        return new Response(
          JSON.stringify({ error: "Upstream form relay failed. Please email contact.lagouttech@gmail.com directly." }),
          { status: 502, headers }
        );
      }
    }

    // Option C: Send email via Resend API if configured
    if (context.env.RESEND_API_KEY) {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${context.env.RESEND_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          from: "LagOut Site <onboarding@resend.dev>",
          to: ["contact.lagouttech@gmail.com"],
          reply_to: email,
          subject: `Demo Request from ${name}`,
          text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`
        })
      });
    }

    return new Response(
      JSON.stringify({ ok: true, message: "Request received. We will reply within one business day." }),
      { status: 200, headers }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "Invalid request payload. Please try again." }),
      { status: 400, headers }
    );
  }
}
