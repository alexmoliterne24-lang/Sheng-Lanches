(() => {
  'use strict';

  const CHAVE = 'sheng-lanches:produtos';
  const CATEGORIAS = ['Hambúrguer', 'Porção', 'Bebida', 'Sobremesa', 'Outro'];
  const EXEMPLOS = [
    { nome: 'X-Burger', categoria: 'Hambúrguer', preco: 15, descricao: 'Pão, hambúrguer, queijo e molho especial.' },
    { nome: 'X-Salada', categoria: 'Hambúrguer', preco: 18, descricao: 'Hambúrguer, queijo, alface, tomate e maionese.' },
    { nome: 'Batata Frita', categoria: 'Porção', preco: 12, descricao: 'Porção de batatas crocantes.' },
    { nome: 'Refrigerante em Lata', categoria: 'Bebida', preco: 6, descricao: 'Consulte os sabores disponíveis.' }
  ];

  const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const $ = (id) => document.getElementById(id);
  const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let produtos = carregar();
  let editandoId = null;
  let excluindoId = null;
  let termo = '';
  let temporizador;

  function novoId() { return Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
  function exemplos() { return EXEMPLOS.map((p) => ({ ...p, id: novoId() })); }

  function carregar() {
    try {
      const bruto = localStorage.getItem(CHAVE);
      if (bruto === null) return exemplos();
      const lista = JSON.parse(bruto);
      return Array.isArray(lista) ? lista : [];
    } catch (e) {
      return exemplos();
    }
  }

  function salvar() {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(produtos));
    } catch (e) {
      aviso('Não foi possível salvar neste navegador. As alterações valem só até fechar a página.');
    }
  }

  function aviso(texto) {
    clearTimeout(temporizador);
    const p = $('aviso');
    p.textContent = texto;
    p.hidden = false;
    temporizador = setTimeout(() => { p.hidden = true; }, 4000);
  }

  function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }

  function botao(texto, classe, aoClicar, rotulo) {
    const b = el('button', classe, texto);
    b.type = 'button';
    b.addEventListener('click', aoClicar);
    if (rotulo) b.setAttribute('aria-label', rotulo);
    return b;
  }

  function semAcento(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  function lerPreco(texto) {
    let t = String(texto).trim().replace(/[R$\s]/g, '');
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    const n = Number(t);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
  }

  function validar(d) {
    if (d.nome.length < 2 || d.nome.length > 100) return 'O nome deve ter de 2 a 100 caracteres.';
    if (!CATEGORIAS.includes(d.categoria)) return 'Escolha uma categoria.';
    if (!(d.preco > 0) || d.preco > 999999.99) return 'Informe um preço maior que zero, como 15,00.';
    if (d.descricao.length > 255) return 'A descrição pode ter até 255 caracteres.';
    return '';
  }

  function itemDe(p) {
    const li = el('li', 'item' + (p.id === editandoId ? ' editando' : ''));
    li.dataset.id = p.id;

    const linha = el('div', 'linha');
    linha.append(el('span', 'nome', p.nome), el('span', 'pontos'), el('span', 'preco', brl.format(p.preco)));

    const detalhe = el('div', 'detalhe');
    if (p.descricao) detalhe.append(el('p', 'desc', p.descricao));

    const acoes = el('div', 'acoes');
    if (p.id === excluindoId) {
      acoes.append(
        el('span', 'pergunta', 'Excluir este produto?'),
        botao('Sim, excluir', 'perigo confirmar', () => excluir(p.id)),
        botao('Cancelar', 'link', () => { excluindoId = null; render(); foco('[data-id="' + p.id + '"] .abrir-exclusao'); })
      );
    } else {
      acoes.append(
        botao('Editar', 'link', () => editar(p.id), 'Editar ' + p.nome),
        botao('Excluir', 'link abrir-exclusao', () => { excluindoId = p.id; render(); foco('.confirmar'); }, 'Excluir ' + p.nome)
      );
    }
    detalhe.append(acoes);
    li.append(linha, detalhe);
    return li;
  }

  function foco(seletor) {
    const e = document.querySelector(seletor);
    if (e) e.focus();
  }

  function render() {
    const total = produtos.length;
    $('contagem').textContent = total === 1 ? '1 produto no cardápio' : total + ' produtos no cardápio';

    const lista = $('lista');
    lista.replaceChildren();

    if (total === 0) {
      const p = el('p', 'vazio', 'Nenhum produto cadastrado. Use o formulário para adicionar o primeiro, ou ');
      p.append(botao('carregar os exemplos', 'link', () => { produtos = exemplos(); salvar(); render(); }));
      p.append('.');
      lista.append(p);
      return;
    }

    const busca = semAcento(termo.trim());
    const filtrados = produtos.filter((p) =>
      semAcento([p.nome, p.categoria, p.descricao || ''].join(' ')).includes(busca));

    if (filtrados.length === 0) {
      lista.append(el('p', 'vazio', 'Nenhum produto encontrado para “' + termo.trim() + '”.'));
      return;
    }

    CATEGORIAS.forEach((cat) => {
      const doGrupo = filtrados
        .filter((p) => p.categoria === cat)
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      if (!doGrupo.length) return;
      const grupo = el('section', 'grupo');
      const ul = el('ul', 'itens');
      doGrupo.forEach((p) => ul.append(itemDe(p)));
      grupo.append(el('h3', '', cat), ul);
      lista.append(grupo);
    });
  }

  function limparForm() {
    $('form').reset();
    editandoId = null;
    $('t-form').textContent = 'Novo produto';
    $('botao-salvar').textContent = 'Cadastrar produto';
    $('botao-cancelar').hidden = true;
    $('erro').textContent = '';
  }

  function editar(id) {
    const p = produtos.find((x) => x.id === id);
    if (!p) return;
    editandoId = id;
    excluindoId = null;
    $('nome').value = p.nome;
    $('categoria').value = p.categoria;
    $('preco').value = p.preco.toFixed(2).replace('.', ',');
    $('descricao').value = p.descricao || '';
    $('t-form').textContent = 'Editar produto';
    $('botao-salvar').textContent = 'Salvar alterações';
    $('botao-cancelar').hidden = false;
    $('erro').textContent = '';
    render();
    $('novo').scrollIntoView({ behavior: reduzirMovimento ? 'auto' : 'smooth', block: 'start' });
    $('nome').focus({ preventScroll: true });
  }

  function excluir(id) {
    produtos = produtos.filter((p) => p.id !== id);
    if (editandoId === id) limparForm();
    excluindoId = null;
    salvar();
    render();
    aviso('Produto excluído.');
  }

  $('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const dados = {
      nome: $('nome').value.trim(),
      categoria: $('categoria').value,
      preco: lerPreco($('preco').value),
      descricao: $('descricao').value.trim()
    };
    const erro = validar(dados);
    if (erro) { $('erro').textContent = erro; return; }

    let mensagem;
    if (editandoId) {
      const i = produtos.findIndex((p) => p.id === editandoId);
      if (i >= 0) produtos[i] = { ...produtos[i], ...dados };
      mensagem = 'Alterações salvas.';
    } else {
      produtos.push({ id: novoId(), ...dados });
      mensagem = 'Produto cadastrado.';
    }
    salvar();
    limparForm();
    render();
    aviso(mensagem);
  });

  $('botao-cancelar').addEventListener('click', () => { limparForm(); render(); });
  $('busca').addEventListener('input', (e) => { termo = e.target.value; render(); });
  $('ir-form').addEventListener('click', () => { setTimeout(() => $('nome').focus(), 0); });

  render();
})();
