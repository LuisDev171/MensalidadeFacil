/* =====================================================
   Mensalidade Fácil | dados e regras
   Tudo fica salvo no navegador (localStorage).
   Use Ajustes > Salvar cópia de segurança para não perder nada.
   ===================================================== */
var Dados = (function () {
  var K = "mensalidade-facil-v1";
  var MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  var MSG_PADRAO = "Olá, {nome}! Tudo bem? Passando para lembrar da mensalidade de {mes}, no valor de {valor}, com vencimento em {vencimento}.\n\n{pix}Se você já pagou, é só desconsiderar. Obrigado!\n{negocio}";

  function pad(n) { return String(n).padStart(2, "0"); }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function hoje() { return iso(new Date()); }
  function parse(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function diasNoMes(ym) { var p = ym.split("-"); return new Date(+p[0], +p[1], 0).getDate(); }
  function addMes(ym, n) { var p = ym.split("-"), d = new Date(+p[0], +p[1] - 1 + n, 1); return d.getFullYear() + "-" + pad(d.getMonth() + 1); }
  function diffDias(a, b) { return Math.round((parse(a) - parse(b)) / 864e5); }
  function money(n) { return "R$ " + Number(n).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function fmt(s) { var p = s.split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }
  function mesNome(ym) { var p = ym.split("-"); return MESES[+p[1] - 1] + " de " + p[0]; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function digitos(t) { return String(t || "").replace(/\D/g, ""); }
  function maskFone(v) {
    var d = digitos(v).slice(0, 11), o = "", c = d.length > 10 ? 7 : 6;
    if (d.length > 0) o = "(" + d.slice(0, 2);
    if (d.length >= 3) o += ") " + d.slice(2, c);
    if (d.length > c) o += "-" + d.slice(c);
    return o;
  }

  function vazio() {
    return {
      cfg: { negocio: "Minha Academia", cidade: "", chaveTipo: "celular", chave: "", recebedor: "", msg: MSG_PADRAO },
      alunos: [], pagamentos: []
    };
  }
  var db;
  function load() {
    try { db = JSON.parse(localStorage.getItem(K)); } catch (e) { db = null; }
    if (!db || !db.cfg) db = vazio();
    db.cfg = Object.assign(vazio().cfg, db.cfg); db.alunos = db.alunos || []; db.pagamentos = db.pagamentos || [];
  }
  function save() { try { localStorage.setItem(K, JSON.stringify(db)); } catch (e) {} }
  load();

  /* ---------- situação de um aluno em um mês ---------- */
  function vencimento(a, ym) { return ym + "-" + pad(Math.min(a.venc, diasNoMes(ym))); }
  function pagamento(a, ym) { return db.pagamentos.filter(function (p) { return p.alunoId === a.id && p.mes === ym; })[0]; }
  function situacao(a, ym, h) {
    h = h || hoje();
    if (a.ativo === false) return { st: "inativo" };
    if (ym < a.inicio.slice(0, 7)) return { st: "nao" };
    var v = vencimento(a, ym), pg = pagamento(a, ym);
    if (pg) return { st: "pago", venc: v, pg: pg };
    var d = diffDias(v, h);
    if (d < 0) return { st: "atrasado", venc: v, dias: -d };
    if (d === 0) return { st: "hoje", venc: v, dias: 0 };
    return { st: "aberto", venc: v, dias: d };
  }
  function doMes(ym) {
    return db.alunos.map(function (a) { return { a: a, s: situacao(a, ym) }; }).filter(function (x) { return x.s.st !== "nao" && x.s.st !== "inativo"; });
  }
  function resumo(ym) {
    var l = doMes(ym), r = { recebido: 0, receber: 0, atrasado: 0, nPago: 0, nAtraso: 0, nTotal: l.length, nHoje: 0 };
    l.forEach(function (x) {
      if (x.s.st === "pago") { r.recebido += x.s.pg.valor; r.nPago++; }
      else { r.receber += x.a.valor; if (x.s.st === "atrasado") { r.atrasado += x.a.valor; r.nAtraso++; } if (x.s.st === "hoje") r.nHoje++; }
    });
    return r;
  }
  /* quanto o aluno deve em meses anteriores (para avisar o dono) */
  function mesesEmAberto(a) {
    var h = hoje(), ym = a.inicio.slice(0, 7), fim = h.slice(0, 7), n = 0;
    while (ym <= fim) { var s = situacao(a, ym, h); if (s.st === "atrasado") n++; ym = addMes(ym, 1); }
    return n;
  }

  /* ---------- ações ---------- */
  function salvarAluno(o) {
    if (o.id) { var a = db.alunos.filter(function (x) { return x.id === o.id; })[0]; Object.assign(a, o); }
    else { o.id = uid(); o.ativo = true; db.alunos.push(o); }
    save(); return o;
  }
  function apagarAluno(id) { db.alunos = db.alunos.filter(function (a) { return a.id !== id; }); db.pagamentos = db.pagamentos.filter(function (p) { return p.alunoId !== id; }); save(); }
  function pagar(alunoId, ym, forma, data, valor) {
    db.pagamentos = db.pagamentos.filter(function (p) { return !(p.alunoId === alunoId && p.mes === ym); });
    db.pagamentos.push({ id: uid(), alunoId: alunoId, mes: ym, valor: valor, forma: forma, data: data }); save();
  }
  function desfazer(alunoId, ym) { db.pagamentos = db.pagamentos.filter(function (p) { return !(p.alunoId === alunoId && p.mes === ym); }); save(); }

  /* ---------- mensagem de cobrança ---------- */
  function txid(a, ym) { return ("MF" + ym.replace("-", "") + a.id).replace(/[^A-Za-z0-9]/g, "").slice(0, 25); }
  function pixDe(a, ym) {
    var c = db.cfg; if (!c.chave || !Pix.chaveOk(c.chave, c.chaveTipo)) return null;
    return Pix.payload({ chave: c.chave, tipo: c.chaveTipo, nome: c.recebedor || c.negocio, cidade: c.cidade || "Brasil", valor: a.valor, txid: txid(a, ym) });
  }
  function mensagem(a, ym) {
    var c = db.cfg, p = pixDe(a, ym), v = vencimento(a, ym);
    var pixTxt = p ? "Para pagar por Pix, copie o código abaixo e cole no app do seu banco (opção Pix copia e cola):\n\n" + p + "\n\n" : "";
    return c.msg.replace(/\{nome\}/g, a.nome.split(" ")[0]).replace(/\{mes\}/g, MESES[+ym.split("-")[1] - 1]).replace(/\{valor\}/g, money(a.valor))
      .replace(/\{vencimento\}/g, fmt(v)).replace(/\{negocio\}/g, c.negocio).replace(/\{pix\}/g, pixTxt);
  }
  function linkWa(a, ym) { var d = digitos(a.tel); if (d.length <= 11) d = "55" + d; return "https://wa.me/" + d + "?text=" + encodeURIComponent(mensagem(a, ym)); }

  /* ---------- exemplo para demonstração ---------- */
  function demo() {
    var h = hoje(), ym = h.slice(0, 7), dia = +h.slice(8, 10);
    var nomes = ["Carlos Silva", "Marina Costa", "João Pedro Lima", "Ana Beatriz", "Rafael Souza", "Camila Rocha", "Bruno Alves", "Larissa Dias", "Felipe Nunes", "Juliana Martins", "Thiago Ramos", "Patrícia Gomes", "Lucas Pereira", "Fernanda Lopes"];
    var valores = [120, 120, 150, 99, 150, 120, 180, 99, 120, 150, 99, 120, 180, 150];
    var vencs = [5, 10, 12, 15, 20, 8, 25, 3, 18, 28, 7, 22, 14, 1];
    db.alunos = db.alunos.filter(function (a) { return !a.demo; }); db.pagamentos = db.pagamentos.filter(function (p) { return !p.demo; });
    nomes.forEach(function (n, i) {
      var v = vencs[i]; if (i === 2) v = Math.max(1, dia); if (i === 5) v = Math.max(1, dia - 3); if (i === 9) v = Math.min(28, dia + 3);
      var a = { id: "d" + i, nome: n, tel: "(12) 9" + (8000 + i * 137) + "-" + (1000 + i * 211), valor: valores[i], venc: v, plano: ["Musculação", "Musculação + aula", "Funcional"][i % 3], inicio: addMes(ym, -5) + "-01", ativo: true, demo: true };
      db.alunos.push(a);
      for (var m = -5; m <= 0; m++) {
        var mm = addMes(ym, m), venc = vencimento(a, mm), pago = diffDias(venc, h) <= 0 && (m < 0 ? !(i === 4 && m === -1) : [0, 1, 3, 6, 7, 10, 12].indexOf(i) > -1) && !(i === 5 && m === 0);
        if (m < 0 ? !(i === 4 && m === -1) : [0, 1, 3, 6, 7, 10, 12].indexOf(i) > -1 && diffDias(venc, h) <= 0) db.pagamentos.push({ id: "dp" + i + m, alunoId: a.id, mes: mm, valor: a.valor, forma: ["Pix", "Pix", "Dinheiro", "Cartão"][(i + m + 8) % 4], data: venc, demo: true });
      }
    });
    save();
  }

  function exportar() { return JSON.stringify(db, null, 1); }
  function importar(txt) {
    var d = JSON.parse(txt);
    if (!d || !Array.isArray(d.alunos) || !Array.isArray(d.pagamentos) || !d.cfg) throw new Error("Arquivo inválido");
    db = d; save(); load();
  }
  function zerar() { db = vazio(); save(); }

  return {
    get db() { return db; }, save: save, MESES: MESES, MSG_PADRAO: MSG_PADRAO,
    pad: pad, iso: iso, hoje: hoje, parse: parse, addMes: addMes, diffDias: diffDias, money: money, fmt: fmt, mesNome: mesNome, esc: esc, digitos: digitos, maskFone: maskFone, uid: uid, diasNoMes: diasNoMes,
    vencimento: vencimento, situacao: situacao, doMes: doMes, resumo: resumo, mesesEmAberto: mesesEmAberto, pagamento: pagamento,
    salvarAluno: salvarAluno, apagarAluno: apagarAluno, pagar: pagar, desfazer: desfazer, pixDe: pixDe, mensagem: mensagem, linkWa: linkWa, demo: demo, exportar: exportar, importar: importar, zerar: zerar
  };
})();
