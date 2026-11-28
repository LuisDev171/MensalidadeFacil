/* =====================================================
   Mensalidade Fácil | interface
   Abas: Painel, Alunos, Recebidos, Ajustes
   ===================================================== */
(function () {
  var D = Dados, db = D.db, $ = function (id) { return document.getElementById(id); }, esc = D.esc, money = D.money;
  var st = { tab: "painel", ym: D.hoje().slice(0, 7), filtro: "atencao", busca: "", sheet: null };
  var ICON = {
    painel: '<rect x="3.5" y="3.5" width="7" height="9" rx="2"/><rect x="13.5" y="3.5" width="7" height="5" rx="2"/><rect x="13.5" y="11.5" width="7" height="9" rx="2"/><rect x="3.5" y="15.5" width="7" height="5" rx="2"/>',
    alunos: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.6 3-5.4 6-5.4s5.4 1.8 6 5.4"/><path d="M16 5.2a3 3 0 010 5.6M18 14.8c1.7.6 2.7 2.3 3 5.2"/>',
    recebidos: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M7 15h3"/>',
    ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>'
  };
  var NOMES = { painel: "Painel", alunos: "Alunos", recebidos: "Recebidos", ajustes: "Ajustes" };
  function ico(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + "</svg>"; }
  function toast(m) { var t = $("toast"); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 2600); }
  function numero(v) { var n = parseFloat(String(v).replace(/\./g, "").replace(",", ".")); return n >= 0 ? Math.round(n * 100) / 100 : NaN; }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function dm(s) { var p = s.split("-"); return p[2] + "/" + p[1]; }
  function mesBar(id1, id2) { return '<div class="datebar"><button type="button" class="arrow" data-m="-1" aria-label="Mês anterior">‹</button><div class="dt">' + cap(D.mesNome(st.ym)) + '</div><button type="button" class="arrow" data-m="1" aria-label="Próximo mês">›</button></div>'; }
  function txtSit(x) {
    var s = x.s;
    if (s.st === "pago") return '<span class="tag ok">Pago em ' + dm(s.pg.data) + " · " + esc(s.pg.forma) + "</span>";
    if (s.st === "atrasado") return '<span class="tag bad">' + s.dias + (s.dias === 1 ? " dia" : " dias") + " de atraso</span>";
    if (s.st === "hoje") return '<span class="tag warn">Vence hoje</span>';
    return '<span class="tag">Vence em ' + dm(s.venc) + (s.dias <= 7 ? " · " + s.dias + (s.dias === 1 ? " dia" : " dias") : "") + "</span>";
  }

  /* ---------- painel ---------- */
  function regua() {
    var n = D.diasNoMes(st.ym), cols = [], i, h = D.hoje();
    for (i = 0; i < n; i++) cols.push([]);
    D.doMes(st.ym).forEach(function (x) { var d = +x.s.venc.slice(8, 10); cols[d - 1].push(x.s.st); });
    var hj = h.slice(0, 7) === st.ym ? +h.slice(8, 10) : 0;
    return '<div class="regua" style="grid-template-columns:repeat(' + n + ',1fr)" role="img" aria-label="Vencimentos ao longo do mês">' + cols.map(function (c, k) {
      return '<div class="c' + (k + 1 === hj ? " hj" : "") + '">' + c.slice(0, 5).map(function (s) { return '<span class="d ' + s + '"></span>'; }).join("") + ((k + 1) % 5 === 0 || k === 0 ? "<small>" + (k + 1) + "</small>" : "") + "</div>";
    }).join("") + "</div>";
  }
  function viewPainel() {
    var r = D.resumo(st.ym), esperado = r.recebido + r.receber, pc = esperado ? r.recebido / esperado * 100 : 0;
    var l = D.doMes(st.ym), f = st.filtro;
    var rank = { atrasado: 0, hoje: 1, aberto: 2, pago: 3 };
    l = l.filter(function (x) { return f === "todos" || (f === "atencao" && (x.s.st === "atrasado" || x.s.st === "hoje")) || (f === "avencer" && x.s.st === "aberto") || (f === "pagos" && x.s.st === "pago"); })
      .sort(function (a, b) { return rank[a.s.st] - rank[b.s.st] || (a.s.venc < b.s.venc ? -1 : 1); });
    var cards = l.map(function (x) {
      var s = x.s, open = s.st !== "pago";
      return '<div class="al ' + s.st + '"><div class="al-top"><b>' + esc(x.a.nome) + '</b><span class="v">' + money(x.a.valor) + '</span></div><div>' + txtSit(x) + (open && D.mesesEmAberto(x.a) > 1 ? ' <span class="tag bad">' + D.mesesEmAberto(x.a) + " meses em aberto</span>" : "") + "</div>" +
        '<div class="acts">' + (open ? '<button type="button" class="btn small primary" data-cobrar="' + x.a.id + '">Cobrar</button><button type="button" class="btn small" data-pix="' + x.a.id + '">Pix</button><button type="button" class="btn small" data-pagar="' + x.a.id + '">Marcar pago</button>' : '<button type="button" class="btn small" data-desfaz="' + x.a.id + '">Desfazer</button>') + "</div></div>";
    }).join("");
    var vazio = !db.alunos.length ? '<div class="card empty">Nenhum aluno cadastrado ainda.<br>Vá em <b>Alunos</b> para adicionar o primeiro, ou em <b>Ajustes</b> para carregar dados de exemplo.</div>'
      : '<div class="card empty">' + (f === "atencao" ? "Ninguém atrasado nem vencendo hoje. 🎉" : "Nada por aqui neste filtro.") + "</div>";
    return mesBar() + '<section class="card hero"><span class="lbl">Recebido em ' + D.mesNome(st.ym) + '</span><div class="big">' + money(r.recebido) + '</div><div class="prog" role="progressbar" aria-valuenow="' + Math.round(pc) + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pc.toFixed(1) + '%"></i></div><p>' + r.nPago + " de " + r.nTotal + " alunos pagaram · esperado " + money(esperado) + "</p></section>" +
      '<div class="pills"><div class="pill"><b>' + money(r.receber) + "</b><span>A receber</span></div><div class=\"pill bad\"><b>" + money(r.atrasado) + "</b><span>Atrasado (" + r.nAtraso + ")</span></div><div class=\"pill\"><b>" + r.nHoje + "</b><span>Vencem hoje</span></div></div>" +
      '<section class="card"><h2 style="font-size:17px">Vencimentos do mês</h2>' + regua() + '<div class="legenda"><span><i style="background:var(--ok)"></i>Pago</span><span><i style="background:var(--bad)"></i>Atrasado</span><span><i style="background:var(--saf)"></i>Hoje</span><span><i style="background:var(--open)"></i>A vencer</span></div></section>' +
      '<div class="chips" role="group" aria-label="Filtro">' + [["atencao", "Precisam de atenção"], ["avencer", "A vencer"], ["pagos", "Pagos"], ["todos", "Todos"]].map(function (c) { return '<button type="button" class="chip" data-f="' + c[0] + '" aria-pressed="' + (f === c[0]) + '">' + c[1] + "</button>"; }).join("") + "</div>" +
      (cards ? '<div class="list">' + cards + "</div>" : vazio);
  }

  /* ---------- alunos ---------- */
  function viewAlunos() {
    var q = st.busca.trim().toLowerCase(), h = D.hoje(), ym = h.slice(0, 7);
    var l = db.alunos.filter(function (a) { return !q || a.nome.toLowerCase().indexOf(q) > -1; }).sort(function (a, b) { return a.nome.localeCompare(b.nome, "pt-BR"); });
    return '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h1 style="font-size:24px">Alunos</h1><span class="muted">' + db.alunos.filter(function (a) { return a.ativo !== false; }).length + ' ativos</span></div>' +
      '<input class="search" id="busca" type="search" placeholder="Buscar pelo nome" value="' + esc(st.busca) + '" aria-label="Buscar aluno">' +
      (l.length ? '<div class="list">' + l.map(function (a) {
        var s = D.situacao(a, ym, h), tag = a.ativo === false ? '<span class="tag">Inativo</span>' : s.st === "pago" ? '<span class="tag ok">Pago</span>' : s.st === "atrasado" ? '<span class="tag bad">Atrasado</span>' : s.st === "hoje" ? '<span class="tag warn">Vence hoje</span>' : s.st === "aberto" ? '<span class="tag">Em dia</span>' : "";
        return '<button type="button" class="li" data-edita="' + a.id + '"><span><b>' + esc(a.nome) + "</b><small>" + esc(a.plano || "Mensalidade") + " · vence dia " + a.venc + "</small></span><span style=\"text-align:right\"><b class=\"num\">" + money(a.valor) + "</b><br>" + tag + "</span></button>";
      }).join("") + "</div>" : '<div class="card empty">' + (q ? "Nenhum aluno com esse nome." : "Nenhum aluno ainda. Toque em “Novo aluno”.") + "</div>") +
      '<button type="button" class="btn primary fab" id="novoAluno">+ Novo aluno</button>';
  }

  /* ---------- recebidos ---------- */
  function viewRecebidos() {
    var ps = db.pagamentos.filter(function (p) { return p.mes === st.ym; }).sort(function (a, b) { return a.data < b.data ? 1 : -1; });
    var tot = ps.reduce(function (s, p) { return s + p.valor; }, 0), forma = {};
    ps.forEach(function (p) { forma[p.forma] = (forma[p.forma] || 0) + p.valor; });
    var nomeDe = function (id) { var a = db.alunos.filter(function (x) { return x.id === id; })[0]; return a ? a.nome : "Aluno removido"; };
    return mesBar() + '<section class="card hero"><span class="lbl">Total recebido</span><div class="big">' + money(tot) + "</div><p>" + ps.length + (ps.length === 1 ? " pagamento" : " pagamentos") + " em " + D.mesNome(st.ym) + "</p></section>" +
      (ps.length ? '<section class="card"><h2 style="font-size:17px">Por forma de pagamento</h2><div class="rank">' + Object.keys(forma).sort(function (a, b) { return forma[b] - forma[a]; }).map(function (k) { return "<div><span>" + esc(k) + '</span><b class="num">' + money(forma[k]) + '</b><span class="bar"><i style="width:' + (tot ? forma[k] / tot * 100 : 0).toFixed(1) + '%"></i></span></div>'; }).join("") + "</div></section>" +
        '<div class="list">' + ps.map(function (p) { return '<div class="li"><span><b>' + esc(nomeDe(p.alunoId)) + "</b><small>" + D.fmt(p.data) + " · " + esc(p.forma) + '</small></span><b class="num">' + money(p.valor) + "</b></div>"; }).join("") + "</div>"
        : '<div class="card empty">Nenhum pagamento registrado neste mês.</div>');
  }

  /* ---------- ajustes ---------- */
  function viewAjustes() {
    var c = db.cfg, ok = c.chave && Pix.chaveOk(c.chave, c.chaveTipo);
    return '<h1 style="font-size:24px">Ajustes</h1><form class="card" id="fc" novalidate><h2 style="font-size:17px">Seu negócio</h2>' +
      '<div class="field"><label for="c-n">Nome</label><input id="c-n" value="' + esc(c.negocio) + '"></div><div class="field"><label for="c-c">Cidade (aparece no Pix)</label><input id="c-c" value="' + esc(c.cidade) + '" placeholder="Ex.: São José dos Campos"></div>' +
      '<h2 style="font-size:17px;margin-top:6px">Chave Pix para receber</h2><p class="help">O dinheiro cai direto na sua conta. O sistema só monta o código de pagamento.</p>' +
      '<div class="row"><div class="field"><label for="c-t">Tipo da chave</label><select id="c-t">' + [["celular", "Celular"], ["cpf", "CPF"], ["cnpj", "CNPJ"], ["email", "E-mail"], ["aleatoria", "Chave aleatória"]].map(function (o) { return '<option value="' + o[0] + '"' + (c.chaveTipo === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + '</select></div></div>' +
      '<div class="field"><label for="c-k">Chave</label><input id="c-k" value="' + esc(c.chave) + '" autocomplete="off"></div><div class="field"><label for="c-r">Nome de quem recebe (opcional)</label><input id="c-r" value="' + esc(c.recebedor) + '" placeholder="Igual ao nome da conta Pix"></div>' +
      (c.chave ? '<p class="tag ' + (ok ? "ok" : "bad") + '" style="align-self:flex-start">' + (ok ? "Chave válida" : "Chave inválida para o tipo escolhido") + "</p>" : "") +
      '<h2 style="font-size:17px;margin-top:6px">Mensagem de cobrança</h2><div class="field"><label for="c-m">Texto enviado no WhatsApp</label><textarea id="c-m">' + esc(c.msg) + '</textarea></div><p class="help">Pode usar: {nome} {mes} {valor} {vencimento} {pix} {negocio}</p><button type="button" class="btn small" id="msgPadrao" style="align-self:flex-start">Restaurar mensagem padrão</button>' +
      '<div class="err" id="c-e" role="alert"></div><button type="submit" class="btn primary block">Salvar ajustes</button></form>' +
      '<section class="card"><h2 style="font-size:17px">Cópia de segurança</h2><p class="help">Os dados ficam só neste aparelho. Salve uma cópia de vez em quando e guarde no Google Drive ou mande para você no WhatsApp.</p><div class="row"><button type="button" class="btn" id="backup">Salvar cópia</button><button type="button" class="btn" id="restaura">Restaurar cópia</button></div></section>' +
      '<section class="card"><h2 style="font-size:17px">Demonstração</h2><p class="help">Preenche o sistema com alunos de exemplo para você ver como funciona.</p><button type="button" class="btn" id="demo">Carregar alunos de exemplo</button><button type="button" class="btn" id="limpaDemo">Remover alunos de exemplo</button><button type="button" class="btn danger" id="zera">Apagar tudo e recomeçar</button></section>';
  }

  /* ---------- janelas ---------- */
  function abrir(html, foco) { $("sheet").innerHTML = html; $("scrim").hidden = false; st.sheet = true; var f = foco && $("sheet").querySelector(foco); if (f) f.focus(); }
  function fechar() { $("scrim").hidden = true; $("sheet").innerHTML = ""; st.sheet = null; }
  function acha(id) { return db.alunos.filter(function (a) { return a.id === id; })[0]; }
  function sheetPagar(id) {
    var a = acha(id);
    abrir('<h2 id="sh-t">Marcar como pago</h2><p><b>' + esc(a.nome) + "</b><br><span class=\"muted\">Mensalidade de " + D.mesNome(st.ym) + "</span></p><form id=\"fPagar\" data-id=\"" + id + '" novalidate style="display:flex;flex-direction:column;gap:12px"><div class="field"><span class="lbl">Forma de pagamento</span><div class="chips" id="fp">' + ["Pix", "Dinheiro", "Cartão"].map(function (f, i) { return '<button type="button" class="chip sel" data-forma="' + f + '" aria-pressed="' + (i === 0) + '">' + f + "</button>"; }).join("") + '</div></div><div class="row"><div class="field"><label for="p-v">Valor (R$)</label><input id="p-v" inputmode="decimal" value="' + String(a.valor).replace(".", ",") + '"></div><div class="field"><label for="p-d">Pago em</label><input id="p-d" type="date" value="' + D.hoje() + '"></div></div><div class="err" id="p-e" role="alert"></div><button type="submit" class="btn primary block">Confirmar pagamento</button><button type="button" class="btn block" data-fecha>Cancelar</button></form>', "#p-v");
  }
  function sheetPix(id) {
    var a = acha(id), p = D.pixDe(a, st.ym);
    if (!p) { abrir('<h2 id="sh-t">Configure o Pix</h2><p>Para gerar o QR Code e o código copia e cola, cadastre sua chave Pix em <b>Ajustes</b>.</p><button type="button" class="btn primary block" data-ir="ajustes">Ir para Ajustes</button><button type="button" class="btn block" data-fecha>Fechar</button>'); return; }
    abrir('<h2 id="sh-t">Pix de ' + esc(a.nome.split(" ")[0]) + '</h2><p class="muted">' + money(a.valor) + " · " + D.mesNome(st.ym) + '</p><div class="qrbox">' + QR.svg(p, 220) + '</div><div class="code" id="cod">' + esc(p) + '</div><button type="button" class="btn primary block" id="copiaPix" data-cod="1">Copiar código Pix</button><a class="btn block" target="_blank" rel="noopener" href="' + D.linkWa(a, st.ym) + '">Enviar cobrança no WhatsApp</a><button type="button" class="btn block" data-fecha>Fechar</button>');
  }
  function sheetAluno(id) {
    var a = id ? acha(id) : { nome: "", tel: "", valor: "", venc: +D.hoje().slice(8, 10) > 28 ? 28 : +D.hoje().slice(8, 10), plano: "", inicio: D.hoje(), ativo: true };
    abrir('<h2 id="sh-t">' + (id ? "Editar aluno" : "Novo aluno") + '</h2><form id="fAluno" data-id="' + (id || "") + '" novalidate style="display:flex;flex-direction:column;gap:12px"><div class="field"><label for="a-n">Nome</label><input id="a-n" value="' + esc(a.nome) + '" autocomplete="off"></div>' +
      '<div class="field"><label for="a-t">WhatsApp</label><input id="a-t" inputmode="tel" placeholder="(12) 99999-9999" value="' + esc(a.tel) + '"></div><div class="row"><div class="field"><label for="a-v">Mensalidade (R$)</label><input id="a-v" inputmode="decimal" value="' + (a.valor === "" ? "" : String(a.valor).replace(".", ",")) + '"></div><div class="field"><label for="a-d">Vence todo dia</label><select id="a-d">' + Array.apply(null, Array(28)).map(function (_, i) { return '<option value="' + (i + 1) + '"' + (a.venc === i + 1 ? " selected" : "") + ">" + (i + 1) + "</option>"; }).join("") + "</select></div></div>" +
      '<div class="field"><label for="a-p">Plano (opcional)</label><input id="a-p" value="' + esc(a.plano || "") + '" placeholder="Ex.: Musculação"></div><div class="field"><label for="a-i">Começou a pagar em</label><input id="a-i" type="date" value="' + a.inicio + '"></div>' +
      (id ? '<div class="field"><span class="lbl">Situação</span><div class="chips"><button type="button" class="chip sel" id="a-at" aria-pressed="' + (a.ativo !== false) + '">' + (a.ativo !== false ? "Aluno ativo" : "Aluno inativo") + "</button></div></div>" : "") +
      '<div class="err" id="a-e" role="alert"></div><button type="submit" class="btn primary block">Salvar</button>' + (id ? '<button type="button" class="btn danger block" data-apaga="' + id + '">Apagar aluno</button>' : "") + '<button type="button" class="btn block" data-fecha>Cancelar</button></form>', "#a-n");
  }

  /* ---------- estrutura ---------- */
  function atrasados() { return D.doMes(D.hoje().slice(0, 7)).filter(function (x) { return x.s.st === "atrasado"; }).length; }
  function render() {
    var corpo = { painel: viewPainel, alunos: viewAlunos, recebidos: viewRecebidos, ajustes: viewAjustes }[st.tab](), at = atrasados();
    $("root").innerHTML = '<header class="top"><div class="top-in"><span class="logo" aria-hidden="true"></span><div class="brand">' + esc(db.cfg.negocio) + "<small>Mensalidade Fácil</small></div></div></header>" +
      '<div class="shell"><nav class="nav" role="tablist" aria-label="Seções">' + Object.keys(NOMES).map(function (k) { return '<button type="button" role="tab" data-tab="' + k + '" aria-selected="' + (st.tab === k) + '">' + ico(k) + NOMES[k] + (k === "painel" && at ? '<span class="badge" aria-label="' + at + ' atrasados">' + at + "</span>" : "") + "</button>"; }).join("") + '</nav><main class="body">' + corpo + "</main></div>";
    document.title = db.cfg.negocio + " · Mensalidade Fácil";
  }

  document.addEventListener("click", function (e) {
    if (e.target === $("scrim")) { fechar(); return; }
    var t = e.target.closest("button, a"); if (!t) return; var d = t.dataset;
    if (d.tab) { st.tab = d.tab; render(); window.scrollTo(0, 0); return; }
    if (d.m) { st.ym = D.addMes(st.ym, +d.m); render(); return; }
    if (d.f) { st.filtro = d.f; render(); return; }
    if (d.fecha !== undefined) { fechar(); return; }
    if (d.ir) { fechar(); st.tab = d.ir; render(); return; }
    if (d.cobrar) { var a = acha(d.cobrar); if (D.digitos(a.tel).length < 10) { toast("Cadastre o WhatsApp deste aluno"); return; } window.open(D.linkWa(a, st.ym), "_blank", "noopener"); return; }
    if (d.pix) { sheetPix(d.pix); return; }
    if (d.pagar) { sheetPagar(d.pagar); return; }
    if (d.desfaz) { D.desfazer(d.desfaz, st.ym); toast("Pagamento desfeito"); render(); return; }
    if (d.forma) { Array.prototype.forEach.call(t.parentNode.children, function (b) { b.setAttribute("aria-pressed", String(b === t)); }); return; }
    if (t.id === "novoAluno") { sheetAluno(); return; }
    if (d.edita) { sheetAluno(d.edita); return; }
    if (t.id === "a-at") { var on = t.getAttribute("aria-pressed") !== "true"; t.setAttribute("aria-pressed", String(on)); t.textContent = on ? "Aluno ativo" : "Aluno inativo"; return; }
    if (d.apaga) { if (confirm("Apagar este aluno e todo o histórico de pagamentos dele? Não dá para desfazer.")) { D.apagarAluno(d.apaga); fechar(); toast("Aluno apagado"); render(); } return; }
    if (t.id === "copiaPix") { var cod = $("cod").textContent; (navigator.clipboard ? navigator.clipboard.writeText(cod) : Promise.reject()).then(function () { toast("Código Pix copiado"); }, function () { toast("Segure no código para copiar"); }); return; }
    if (t.id === "msgPadrao") { $("c-m").value = D.MSG_PADRAO; return; }
    if (t.id === "backup") { var b = new Blob([D.exportar()], { type: "application/json" }), u = URL.createObjectURL(b), l = document.createElement("a"); l.href = u; l.download = "mensalidade-facil-" + D.hoje() + ".json"; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 500); toast("Cópia salva"); return; }
    if (t.id === "restaura") { $("arq").click(); return; }
    if (t.id === "demo") { D.demo(); db = D.db; st.tab = "painel"; toast("Alunos de exemplo carregados"); render(); return; }
    if (t.id === "limpaDemo") { db.alunos = db.alunos.filter(function (a) { return !a.demo; }); db.pagamentos = db.pagamentos.filter(function (p) { return !p.demo; }); D.save(); toast("Exemplos removidos"); return; }
    if (t.id === "zera") { if (confirm("Apagar TUDO (alunos, pagamentos e ajustes)? Não dá para desfazer.")) { D.zerar(); db = D.db; render(); toast("Tudo apagado"); } return; }
  });
  document.addEventListener("input", function (e) {
    if (e.target.id === "busca") { st.busca = e.target.value; var pos = e.target.selectionStart; render(); var b = $("busca"); b.focus(); b.setSelectionRange(pos, pos); }
    if (e.target.id === "a-t") e.target.value = D.maskFone(e.target.value);
  });
  $("arq").addEventListener("change", function (e) {
    var f = e.target.files[0]; if (!f) return; var r = new FileReader();
    r.onload = function () { try { if (!confirm("Restaurar esta cópia? Os dados atuais serão substituídos.")) return; D.importar(r.result); db = D.db; render(); toast("Cópia restaurada"); } catch (er) { toast("Esse arquivo não é uma cópia válida"); } };
    r.readAsText(f); e.target.value = "";
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && st.sheet) fechar(); });
  document.addEventListener("submit", function (e) {
    e.preventDefault(); var f = e.target.id;
    if (f === "fPagar") {
      var v = numero($("p-v").value), forma = document.querySelector("#fp [aria-pressed=true]").dataset.forma;
      if (isNaN(v) || v <= 0) { $("p-e").textContent = "Digite o valor, por exemplo 120,00."; return; }
      D.pagar(e.target.dataset.id, st.ym, forma, $("p-d").value || D.hoje(), v); fechar(); toast("Pagamento registrado"); render();
    } else if (f === "fAluno") {
      var nome = $("a-n").value.trim(), val = numero($("a-v").value), er = $("a-e");
      if (nome.length < 2) { er.textContent = "Digite o nome do aluno."; return; }
      if (isNaN(val) || val <= 0) { er.textContent = "Digite o valor da mensalidade, por exemplo 120,00."; return; }
      if (D.digitos($("a-t").value).length && D.digitos($("a-t").value).length < 10) { er.textContent = "O WhatsApp precisa ter DDD e número."; return; }
      var o = { nome: nome, tel: $("a-t").value, valor: val, venc: +$("a-d").value, plano: $("a-p").value.trim(), inicio: $("a-i").value || D.hoje() };
      if (e.target.dataset.id) { o.id = e.target.dataset.id; o.ativo = $("a-at").getAttribute("aria-pressed") === "true"; }
      D.salvarAluno(o); fechar(); toast("Aluno salvo"); render();
    } else if (f === "fc") {
      var n = $("c-n").value.trim(), k = $("c-k").value.trim(), tp = $("c-t").value;
      if (n.length < 2) { $("c-e").textContent = "Digite o nome do negócio."; return; }
      if (k && !Pix.chaveOk(k, tp)) { $("c-e").textContent = "A chave Pix não confere com o tipo escolhido. Confira os números ou troque o tipo."; return; }
      if (!/\{valor\}/.test($("c-m").value)) { $("c-e").textContent = "A mensagem precisa ter {valor}, para o aluno saber quanto pagar."; return; }
      Object.assign(db.cfg, { negocio: n, cidade: $("c-c").value.trim(), chaveTipo: tp, chave: k, recebedor: $("c-r").value.trim(), msg: $("c-m").value });
      D.save(); toast("Ajustes salvos"); render();
    }
  });

  render();
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) navigator.serviceWorker.register("sw.js").catch(function () {});
})();
