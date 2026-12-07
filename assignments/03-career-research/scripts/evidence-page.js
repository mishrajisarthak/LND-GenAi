const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => escapes[character]);

export function evidencePage(group, mode) {
  const rows = group.results.map(({ name, requestBody, status, responseBody, passed }) => `
    <article>
      <header><h2>${escape(name)}</h2><span class="${passed ? 'pass' : 'fail'}">HTTP ${status} · ${passed ? 'PASS' : 'FAIL'}</span></header>
      <div class="columns"><div><h3>Request JSON</h3><pre>${escape(JSON.stringify(requestBody, null, 2))}</pre></div>
      <div><h3>Response JSON</h3><pre>${escape(JSON.stringify(responseBody, null, 2))}</pre></div></div>
    </article>`).join('');

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${escape(group.title)}</title>
<style>
  *{box-sizing:border-box} body{margin:0;padding:26px 38px;font-family:Arial,sans-serif;background:#eaf0f5;color:#132a40}
  main{max-width:1520px;margin:auto} h1{margin:0 0 7px;font-size:30px} p{margin:6px 0 14px;font-size:15px}
  code,pre{font-family:Consolas,monospace} article{border:1px solid #becedc;background:white;border-radius:7px;padding:9px 13px;margin:0 0 8px}
  header{display:flex;align-items:center;justify-content:space-between;gap:20px;border-bottom:1px solid #dbe5ed;padding-bottom:5px}
  h2{font-size:16px;margin:0} h3{font-size:12px;margin:0 0 3px;color:#304c66}
  .columns{display:grid;grid-template-columns:38% minmax(0,1fr);gap:16px;margin-top:5px}
  pre{font-size:13px;line-height:1.23;white-space:pre-wrap;overflow-wrap:anywhere;margin:0}
  .pass{color:#075738}.fail{color:#9a1322}.pass,.fail{font-size:13px;font-weight:bold}
</style></head>
<body><main><h1>${escape(group.title)}</h1><p><code>POST ${escape(group.route)}</code> · ${group.results.length} tested requests · ${escape(mode)}</p>${rows}</main></body></html>`;
}
