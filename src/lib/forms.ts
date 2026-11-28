/**
 * WaysZ forms — the browser side. The server side is public/contact.php (plain PHP on the cPanel hosting): it
 * validates again, stops spam bots and sends ONE email to info@waysz.org.
 *
 * Markup contract (every form):
 *   <form data-form="contact" data-messages={JSON.stringify(t.form)} method="post" action="/contact.php" novalidate>
 *     <input id="contact-name" name="name" required aria-describedby="contact-name-error">
 *     <p id="contact-name-error" class="field__error" aria-live="polite"></p>
 *     …
 *     radio group: every radio carries data-error="<id of the group's error element>"
 *     <input type="hidden" name="_started">   ← stamped here on load (minimum fill time, checked by the server)
 *     <button type="submit">…</button>
 *     <p data-form-status role="status"></p>
 *   </form>
 *
 * Events dispatched on the <form> (the contact-form / form-flight motion scenes listen to them):
 *   'waysz:form-success'  ·  'waysz:form-error' (detail.reason: 'validation' | 'network')
 */

type FormMessages = {
  required: string; phone: string; email: string; service: string;
  success: string; error: string; sending: string;
};
type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/**
 * WHERE MESSAGES GO — the only rule:
 *   the real site (waysz.org, any host that runs PHP) → POST to ENDPOINT (public/contact.php)
 *   localhost and *.vercel.app previews              → simulated send (PHP does not run there; the client tests
 *                                                       the form on the Vercel preview and sees the success state)
 */
const ENDPOINT = '/contact.php';
const isPreviewHost = (host: string) =>
  host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host.endsWith('.vercel.app');

async function send(formName: string, data: FormData): Promise<void> {
  if (isPreviewHost(location.hostname)) {
    console.info(`[forms] simulated send (preview host) → "${formName}"`, Object.fromEntries(data));
    await new Promise((resolve) => setTimeout(resolve, 700));
    return;
  }
  data.append('form', formName);
  const res = await fetch(ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
  const body = (await res.json().catch(() => null)) as { ok?: boolean } | null;
  if (!res.ok || !body?.ok) throw new Error(`Form endpoint answered ${res.status}`);
}

function messageFor(field: Field, msgs: FormMessages): string {
  const v = field.validity;
  if (v.valueMissing) return field instanceof HTMLSelectElement ? msgs.service : msgs.required;
  if (field.type === 'email') return msgs.email;
  if (field.type === 'tel') return msgs.phone;
  return msgs.required;
}

/** a radio group shares one error element (data-error) and is marked invalid as a whole */
function setError(field: Field, text: string) {
  const group = field instanceof HTMLInputElement && field.type === 'radio' && field.form
    ? [...field.form.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${CSS.escape(field.name)}"]`)]
    : [field];
  for (const f of group) {
    if (text) f.setAttribute('aria-invalid', 'true');
    else f.removeAttribute('aria-invalid');
  }
  const out = document.getElementById(field.dataset.error ?? `${field.id}-error`);
  if (out) out.textContent = text;
}

export function initForms() {
  document.querySelectorAll<HTMLFormElement>('form[data-form]').forEach((form) => {
    const msgs = JSON.parse(form.dataset.messages || '{}') as FormMessages;
    const status = form.querySelector<HTMLElement>('[data-form-status]');
    const submit = form.querySelector<HTMLButtonElement>('[type="submit"]');
    const fields = () =>
      [...form.elements].filter((el): el is Field => 'validity' in el && (el as Field).willValidate);

    form.noValidate = true;
    // when the page was opened: the server refuses messages sent faster than a person can type (spam bots)
    const started = form.querySelector<HTMLInputElement>('input[name="_started"]');
    if (started) started.defaultValue = String(Math.floor(Date.now() / 1000));

    // Clear a field's error as soon as it becomes valid
    form.addEventListener('input', (e) => {
      const f = e.target as Field;
      if (f.getAttribute?.('aria-invalid') === 'true' && f.checkValidity()) setError(f, '');
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      let firstInvalid: Field | null = null;
      for (const f of fields()) {
        if (f.checkValidity()) setError(f, '');
        else { setError(f, messageFor(f, msgs)); firstInvalid ??= f; }
      }
      if (firstInvalid) {
        firstInvalid.focus();
        form.dispatchEvent(new CustomEvent('waysz:form-error', { detail: { reason: 'validation' } }));
        return;
      }

      const label = submit?.textContent ?? '';
      if (submit) { submit.disabled = true; submit.textContent = msgs.sending; }
      if (status) { status.textContent = ''; delete status.dataset.state; }
      try {
        await send(form.dataset.form!, new FormData(form));
        if (status) { status.textContent = msgs.success; status.dataset.state = 'success'; }
        form.reset();
        form.dispatchEvent(new CustomEvent('waysz:form-success'));
      } catch (err) {
        console.error('[forms]', err);
        if (status) { status.textContent = msgs.error; status.dataset.state = 'error'; }
        form.dispatchEvent(new CustomEvent('waysz:form-error', { detail: { reason: 'network' } }));
      } finally {
        if (submit) { submit.disabled = false; submit.textContent = label; }
      }
    });
  });
}
