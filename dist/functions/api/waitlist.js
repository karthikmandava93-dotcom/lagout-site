// Cloudflare Pages Function: POST /api/waitlist
// Handles LagOut Labs early-access signups with validation + honeypot protection.

export async function onRequestPost(context) {
  const headers = { "Content-Type": "application/json" };

  try {
    const body = await context.request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const consent = Boolean(body.consent);
    const honeypot = String(body.website || "").trim();

    if (honeypot) {
      return new Response(
        JSON.stringify({ ok: true, message: "You are on the LagOut Labs early-access list." }),
        { status: 200, headers }
      );
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(JSON.stringify({ error: "Please provide a valid email address." }), { status: 400, headers });
    }

    if (!consent) {
      return new Response(JSON.stringify({ error: "Consent is required to join the waitlist." }), { status: 400, headers });
    }

    const record = {
      type: "labs_waitlist",
      email,
      consent: true,
      submittedAt: new Date().toISOString()
    };

    if (context.env.LEADS_KV) {
      await context.env.LEADS_KV.put(`waitlist:${email}`, JSON.stringify(record));
    }

    if (context.env.FORMSPREE_WAITLIST_URL) {
      await fetch(context.env.FORMSPREE_WAITLIST_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(record)
      });
    }

    return new Response(
      JSON.stringify({ ok: true, message: "You are on the LagOut Labs early-access list." }),
      { status: 200, headers }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "Unable to process signup right now. Please try again." }),
      { status: 400, headers }
    );
  }
}
