const API_URL = "https://script.google.com/macros/s/AKfycbz1ZBE8fHeQpF4w8tn85nbhLpn_YOpa_Leg5tm53NoISLOOxM7oTnnZDekWJlb0TIVU/exec";
const CACHE_KEY = "girassois-produtos-v1";

document.getElementById('year').textContent = new Date().getFullYear();

const grid = document.getElementById('productsGrid');
const categoryList = document.getElementById('categoryList');
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearch');
const resultsCount = document.getElementById('resultsCount');
const emptyState = document.getElementById('emptyState');
const resetFiltersBtn = document.getElementById('resetFilters');

let todosProdutos = [];
let categoriaAtiva = 'Todas';
let termoBusca = '';

const normalizar = (texto) => String(texto ?? '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const urlImagem = (src) => {
  const caminho = String(src ?? '').trim();
  return caminho.startsWith('imagens/')
    ? `https://raw.githubusercontent.com/girassoisparaoceu/girassoisparaoceu/main/${caminho}`
    : caminho;
};

const escapar = (texto) => String(texto ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

// Versículo do dia (gira pela data, sem precisar atualizar o site)
const versiculos = [
  ['O choro pode durar uma noite, mas a alegria vem pela manhã.', 'Salmos 30:5'],
  ['Entrega o teu caminho ao Senhor; confia nele, e ele tudo fará.', 'Salmos 37:5'],
  ['Seja forte e corajoso; não temas, porque o Senhor teu Deus é contigo.', 'Josué 1:9'],
  ['Tudo posso naquele que me fortalece.', 'Filipenses 4:13'],
  ['O Senhor é o meu pastor; nada me faltará.', 'Salmos 23:1'],
  ['Alegrai-vos na esperança, sede pacientes na tribulação, perseverai na oração.', 'Romanos 12:12'],
  ['Porque sou eu que conheço os planos que tenho para vocês, planos de fazê-los prosperar e não de lhes causar dano.', 'Jeremias 29:11']
];
const hoje = new Date();
const indiceVersiculo = Math.floor(Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()) / 86400000) % versiculos.length;
const [textoVersiculo, refVersiculo] = versiculos[indiceVersiculo];
document.getElementById('dailyVerse').textContent = `“${textoVersiculo}”`;
document.getElementById('dailyVerseRef').textContent = refVersiculo;
document.getElementById('shareVerse').addEventListener('click', () => {
  const msg = `🌻 ${textoVersiculo}\n— ${refVersiculo}\n\nGirassóis para o Céu`;
  window.location.href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
});
document.getElementById('copyVerse').addEventListener('click', async (e) => {
  try {
    await navigator.clipboard.writeText(`${textoVersiculo} — ${refVersiculo}`);
    e.target.textContent = 'Copiado ✓';
    setTimeout(() => { e.target.textContent = 'Copiar'; }, 1800);
  } catch { /* navegador sem permissão de cópia */ }
});

async function carregarProdutos() {
  // Mostra o cache primeiro (abre rápido), depois atualiza da planilha
  try {
    const cache = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]');
    if (Array.isArray(cache) && cache.length) {
      todosProdutos = cache;
      renderizarCategorias();
      filtrarERenderizar();
    }
  } catch { /* cache inválido */ }

  try {
    const resposta = await fetch(API_URL);
    const dados = await resposta.json();
    if (Array.isArray(dados)) {
      todosProdutos = dados;
      localStorage.setItem(CACHE_KEY, JSON.stringify(dados));
      renderizarCategorias();
      filtrarERenderizar();
    }
  } catch (erro) {
    console.error('Erro ao carregar os achadinhos:', erro);
    if (!todosProdutos.length) {
      grid.innerHTML = `<div style="text-align:center;grid-column:1/-1;padding:32px">
        <p>Não conseguimos carregar os achadinhos agora.</p>
        <button type="button" onclick="location.reload()" style="margin-top:12px;padding:12px 20px;border:0;border-radius:999px;background:#d4a34b;font-weight:700;cursor:pointer">Tentar de novo</button>
      </div>`;
    }
  }
}

function renderizarCategorias() {
  const categorias = ['Todas', ...new Set(todosProdutos.map(p => p.categoria).filter(Boolean))];
  if (!categorias.includes(categoriaAtiva)) categoriaAtiva = 'Todas';
  categoryList.innerHTML = '';
  categorias.forEach(cat => {
    const qtd = cat === 'Todas' ? todosProdutos.length
      : todosProdutos.filter(p => p.categoria === cat).length;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = `${cat} (${qtd})`;
    btn.className = cat === categoriaAtiva ? 'active' : '';
    btn.addEventListener('click', () => {
      categoriaAtiva = cat;
      renderizarCategorias();
      filtrarERenderizar();
    });
    categoryList.appendChild(btn);
  });
}

function filtrarERenderizar() {
  const termo = normalizar(termoBusca);
  const filtrados = todosProdutos.filter(produto => {
    const bateCategoria = categoriaAtiva === 'Todas' || produto.categoria === categoriaAtiva;
    const bateBusca = !termo
      || normalizar(produto.nome).includes(termo)
      || normalizar(produto.descricao).includes(termo)
      || normalizar(produto.categoria).includes(termo);
    return bateCategoria && bateBusca;
  });

  resultsCount.textContent = `${filtrados.length} ${filtrados.length === 1 ? 'achadinho' : 'achadinhos'}`;
  grid.innerHTML = '';
  emptyState.hidden = filtrados.length > 0;

  filtrados.forEach(produto => {
    const article = document.createElement('article');
    article.className = 'product-card';
    article.innerHTML = `
      <img src="${escapar(urlImagem(produto.imagem))}" alt="${escapar(produto.nome)}" class="product-image" loading="lazy"
           onerror="this.onerror=null;this.src='https://raw.githubusercontent.com/girassoisparaoceu/girassoisparaoceu/main/imagens/logo-girassois.png'">
      <div class="product-info">
        <span class="product-category">${escapar(produto.categoria)}</span>
        <h3 class="product-title">${escapar(produto.nome)}</h3>
        <p class="product-desc">${escapar(produto.descricao)}</p>
        <a href="${escapar(produto.link)}" target="_blank" rel="noopener noreferrer sponsored nofollow" class="product-link">
          Ver na Shopee <span>↗</span>
        </a>
      </div>`;
    grid.appendChild(article);
  });
}

searchInput.addEventListener('input', (e) => {
  termoBusca = e.target.value;
  clearSearchBtn.style.display = termoBusca.length > 0 ? 'block' : 'none';
  filtrarERenderizar();
});
clearSearchBtn.addEventListener('click', () => {
  termoBusca = '';
  searchInput.value = '';
  clearSearchBtn.style.display = 'none';
  filtrarERenderizar();
  searchInput.focus();
});
resetFiltersBtn.addEventListener('click', () => {
  termoBusca = '';
  searchInput.value = '';
  clearSearchBtn.style.display = 'none';
  categoriaAtiva = 'Todas';
  renderizarCategorias();
  filtrarERenderizar();
});

carregarProdutos();
