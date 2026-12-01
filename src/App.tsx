import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
import {
  ArrowDown, ArrowLeft, ArrowRight, Bike, Check, ChevronDown, CircleHelp,
  Clock3, Coffee, Image as ImageIcon, Leaf, LockKeyhole, LogOut, Menu, Minus, PackageCheck, Pencil, Plus,
  MapPin, Search, Settings2, ShieldCheck, ShoppingBag, ShoppingCart, Sparkles,
  Store as StoreIcon, Trash2, UtensilsCrossed, X,
} from "lucide-react";
import { supabase, type Category, type Product, type ProductOption, type ProductOptionGroup, type Profile, type Store } from "./lib/supabase";
import { removeStoreImage, uploadStoreImage } from "./lib/storage";

type ProductChoice = { group: ProductOptionGroup; options: ProductOption[] };
type CartLine = { lineId: string; product: Product; quantity: number; choices: ProductChoice[]; notes: string };
type EditableOption = { id?: string; name: string; price_delta: number; is_available: boolean; position: number };
type EditableGroup = { id?: string; name: string; min_choices: number; max_choices: number; position: number; options: EditableOption[] };
const weekDays = [
  { id: 1, short: "Seg", name: "Segunda" },
  { id: 2, short: "Ter", name: "Terça" },
  { id: 3, short: "Qua", name: "Quarta" },
  { id: 4, short: "Qui", name: "Quinta" },
  { id: 5, short: "Sex", name: "Sexta" },
  { id: 6, short: "Sáb", name: "Sábado" },
  { id: 7, short: "Dom", name: "Domingo" },
];

const allWeekDays = weekDays.map((day) => day.id);
const todayWeekDay = () => new Date().getDay() || 7;

const demoStore: Store = {
  id: "demo",
  name: "Quintal & Brasa",
  slug: "quintal-e-brasa",
  description: "Comida de verdade, feita com carinho.",
  address: "Endereço de demonstração (não real): Rua das Flores, 123 - Centro, São Paulo - SP",
  delivery_time: "30–45 min",
  whatsapp: "5511999999999",
  is_active: true,
  cover_image: "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1600&q=85",
  logo_url: null,
};

const demoCategories: Category[] = [
  { id: "cat-1", store_id: "demo", name: "Mais pedidos", position: 0 },
  { id: "cat-2", store_id: "demo", name: "Pratos da casa", position: 1 },
  { id: "cat-3", store_id: "demo", name: "Para compartilhar", position: 2 },
  { id: "cat-4", store_id: "demo", name: "Bebidas", position: 3 },
];

const demoProducts: Product[] = [
  { id: "p1", store_id: "demo", category_id: "cat-1", name: "Quentinha baby", description: "Monte sua quentinha escolhendo arroz, feijão e acompanhamentos.", price: 13, image_url: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80", is_available: true, available_weekdays: allWeekDays },
  { id: "p2", store_id: "demo", category_id: "cat-1", name: "Bowl de salmão", description: "Salmão grelhado, arroz japonês, avocado, pepino e molho cítrico.", price: 42, image_url: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80", is_available: true, available_weekdays: allWeekDays },
  { id: "p3", store_id: "demo", category_id: "cat-2", name: "Frango crocante", description: "Sobrecoxa empanada, purê rústico e salada fresca da estação.", price: 36.5, image_url: "https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=800&q=80", is_available: true, available_weekdays: allWeekDays },
  { id: "p4", store_id: "demo", category_id: "cat-2", name: "Nhoque de mandioquinha", description: "Feito à mão, molho de tomate assado e parmesão de longa maturação.", price: 39, image_url: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80", is_available: true, available_weekdays: allWeekDays },
  { id: "p5", store_id: "demo", category_id: "cat-3", name: "Batata rústica", description: "Batatas douradas com alecrim e aioli da casa.", price: 19, image_url: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80", is_available: true, available_weekdays: allWeekDays },
  { id: "p6", store_id: "demo", category_id: "cat-4", name: "Limonada de morango", description: "Morango fresco, limão siciliano e água com gás.", price: 12, image_url: "https://images.unsplash.com/photo-1513558161293-cdaf765edfd7?auto=format&fit=crop&w=800&q=80", is_available: true, available_weekdays: allWeekDays },
];

const demoOptionGroups: ProductOptionGroup[] = [
  { id: "g-rice", store_id: "demo", product_id: "p1", name: "Arroz", min_choices: 1, max_choices: 1, position: 0 },
  { id: "g-beans", store_id: "demo", product_id: "p1", name: "Feijão", min_choices: 1, max_choices: 1, position: 1 },
  { id: "g-extras", store_id: "demo", product_id: "p1", name: "Acompanhamentos", min_choices: 0, max_choices: 3, position: 2 },
];
const demoOptions: ProductOption[] = [
  { id: "o-rice-1", store_id: "demo", group_id: "g-rice", name: "Arroz branco", price_delta: 0, is_available: true, position: 0 },
  { id: "o-rice-2", store_id: "demo", group_id: "g-rice", name: "Arroz de festa", price_delta: 0, is_available: true, position: 1 },
  { id: "o-rice-3", store_id: "demo", group_id: "g-rice", name: "Sem arroz", price_delta: 0, is_available: true, position: 2 },
  { id: "o-beans-1", store_id: "demo", group_id: "g-beans", name: "Carioca", price_delta: 0, is_available: true, position: 0 },
  { id: "o-beans-2", store_id: "demo", group_id: "g-beans", name: "Arrumadinho de feijão macassar", price_delta: 2, is_available: true, position: 1 },
  { id: "o-beans-3", store_id: "demo", group_id: "g-beans", name: "Fava", price_delta: 2, is_available: true, position: 2 },
  { id: "o-extra-1", store_id: "demo", group_id: "g-extras", name: "Farofa da casa", price_delta: 0, is_available: true, position: 0 },
  { id: "o-extra-2", store_id: "demo", group_id: "g-extras", name: "Ovo", price_delta: 2, is_available: true, position: 1 },
];

const money = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function Logo({ inverse = false, compact = false }: { inverse?: boolean; compact?: boolean }) {
  return <Link className={`brand ${inverse ? "brand-inverse" : ""} ${compact ? "brand-compact" : ""}`} to="/" aria-label="Wantfood início">
    <span className="brand-mark"><UtensilsCrossed size={21} strokeWidth={2.2} /><i /></span>
    {!compact && <span className="brand-name">want<span>food</span></span>}
  </Link>;
}

function PublicNav() {
  return <header className="site-nav"><div className="container nav-inner">
    <Logo />
    <nav className="nav-links"><a href="#como-funciona">Como funciona</a><a href="#recursos">Recursos</a><a href="#para-lojas">Para sua loja</a></nav>
    <div className="nav-actions"><Link className="nav-login" to="/login">Entrar</Link><Link className="button button-dark button-small" to="/login">Começar agora <ArrowRight size={16} /></Link></div>
    <a className="mobile-nav-link" href="#para-lojas" aria-label="Conheça a Wantfood"><Menu size={23} /></a>
  </div></header>;
}

function LandingPage() {
  return <div className="landing">
    <PublicNav />
    <main>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> O jeito mais leve de pedir</div>
            <h1>Seu cardápio<br />merece <span>mais sabor.</span></h1>
            <p className="hero-text">Uma vitrine digital bonita, pedidos organizados e conversa direta no WhatsApp. Simples para você. Delicioso para seus clientes.</p>
            <div className="hero-buttons"><Link to="/cardapio/quintal-e-brasa" className="button button-primary">Conheça o cardápio <ArrowRight size={17} /></Link><a className="text-link" href="#como-funciona">Veja como funciona <ArrowDown size={16} /></a></div>
            <div className="hero-proof"><div className="proof-avatars"><span>J</span><span>M</span><span>A</span></div><div><strong>Feito para negócios de verdade</strong><small>Mais carinho em cada pedido.</small></div></div>
          </div>
          <div className="hero-visual">
            <div className="hero-image-wrap"><img src="https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1300&q=90" alt="Mesa posta com pratos de restaurante" /><div className="image-shade" /></div>
            <div className="hero-floating-card order-float"><span className="float-icon"><ShoppingBag size={18} /></span><span><b>Pedido prontinho!</b><small>Indo direto pro WhatsApp</small></span><Check className="float-check" size={18} /></div>
            <div className="hero-floating-card rating-float"><span className="rating-star">✦</span><span><b>Seu menu, do seu jeito</b><small>Personalizado para sua marca</small></span></div>
            <span className="hero-blob" />
          </div>
        </div>
        <div className="container hero-foot"><span><ShieldCheck size={16} /> Pedido direto no WhatsApp</span><span><Clock3 size={16} /> Configuração simples</span><span><HeartIcon /> Feito para crescer junto</span></div>
      </section>

      <section className="value-section" id="como-funciona"><div className="container">
        <div className="section-heading"><span className="eyebrow">Pequeno no esforço. Grande no resultado.</span><h2>Você cuida da cozinha.<br /><span>A Wantfood cuida do caminho.</span></h2><p>Seu cliente escolhe com calma, você recebe o pedido completo e os dois saem felizes.</p></div>
        <div className="steps-grid">
          <div className="step-card"><div className="step-number">01</div><div className="step-icon"><StoreIcon size={22} /></div><h3>Monte sua vitrine</h3><p>Cadastre seus pratos, fotos e preços. Seu cardápio fica bonito em qualquer tela.</p></div>
          <div className="step-card"><div className="step-number">02</div><div className="step-icon"><ShoppingCart size={22} /></div><h3>Receba pedidos completos</h3><p>O cliente escolhe os itens, confere o total e informa como quer receber.</p></div>
          <div className="step-card"><div className="step-number">03</div><div className="step-icon"><ArrowRight size={22} /></div><h3>Finalize no WhatsApp</h3><p>O pedido chega formatado na conversa da sua loja. Atendimento direto, sem ruído.</p></div>
        </div>
      </div></section>

      <section className="feature-section" id="recursos"><div className="container feature-grid">
        <div className="feature-visual"><div className="phone-frame"><div className="phone-notch" /><div className="phone-header"><span>Quintal & Brasa</span><small>Aberto agora · 30–45 min</small></div><img src={demoProducts[0].image_url!} alt="Quentinha feita na hora" /><div className="phone-product"><span>Quentinha baby</span><small>Escolha seu arroz, feijão e acompanhamentos...</small><b>R$ 13,00</b></div><div className="phone-product-row"><span>Escolha 1 tipo de arroz</span><b>Obrigatório</b></div><div className="phone-add"><Plus size={16} /> Personalizar pedido</div></div><div className="feature-sticker"><Sparkles size={16} /> Seu negócio com cara de marca</div></div>
        <div className="feature-copy"><span className="eyebrow">Uma experiência que dá fome</span><h2>Um cardápio que<br />abre o <span>apetite.</span></h2><p>Chega de foto apagada e lista confusa. Mostre o melhor do seu negócio com um cardápio leve, intuitivo e pensado para vender no celular.</p><ul className="check-list"><li><Check size={17} /> Compartilhe um link exclusivo da sua loja</li><li><Check size={17} /> Deixe preços e disponibilidade sempre em dia</li><li><Check size={17} /> Receba pedidos sem cadastro obrigatório</li></ul><Link className="text-link" to="/cardapio/quintal-e-brasa">Experimentar o cardápio demo <ArrowRight size={16} /></Link></div>
      </div></section>

      <section className="owner-section" id="para-lojas"><div className="container owner-card">
        <div><span className="eyebrow eyebrow-light">Mais tempo para o que importa</span><h2>Seu restaurante.<br />Seu ritmo. <span>Seu resultado.</span></h2><p>Um painel prático para você controlar sua vitrine, enquanto sua equipe segue fazendo o que faz de melhor.</p><Link className="button button-light" to="/login">Quero conhecer <ArrowRight size={17} /></Link></div>
        <div className="owner-art"><div className="dashboard-mini"><div className="mini-top"><span /><span /><span /></div><div className="mini-heading">Bom dia! <b>Seu negócio está crescendo.</b></div><div className="mini-stats"><div><small>Pedidos hoje</small><b>24</b></div><div><small>Itens no menu</small><b>18</b></div></div><div className="mini-item"><span className="mini-food" /> Burger da casa <small>Disponível</small></div><div className="mini-item"><span className="mini-food mini-food-2" /> Bowl de salmão <small>Disponível</small></div></div><div className="owner-sparkle">✳</div></div>
      </div></section>

      <section className="final-cta"><div className="container"><span className="eyebrow">Uma boa ideia merece ser servida</span><h2>Vamos colocar seu cardápio<br /><span>no mundo?</span></h2><p>Comece pelo essencial. Cresça no seu tempo.</p><Link className="button button-primary" to="/login">Criar meu cardápio <ArrowRight size={17} /></Link></div></section>
    </main>
    <footer className="site-footer"><div className="container footer-inner"><Logo /><span>© 2026 Wantfood · Feito com carinho para quem alimenta a cidade.</span><a href="mailto:Thuliocosta8@gmail.com">Fale com a gente</a></div></footer>
  </div>;
}

function HeartIcon() { return <Leaf size={16} />; }

function Storefront() {
  const { slug = "" } = useParams();
  const isDemo = slug === demoStore.slug;
  const [store, setStore] = useState<Store | null>(isDemo ? demoStore : null);
  const [categories, setCategories] = useState<Category[]>(isDemo ? demoCategories : []);
  const [products, setProducts] = useState<Product[]>(isDemo ? demoProducts : []);
  const [optionGroups, setOptionGroups] = useState<ProductOptionGroup[]>(isDemo ? demoOptionGroups : []);
  const [options, setOptions] = useState<ProductOption[]>(isDemo ? demoOptions : []);
  const [activeCategory, setActiveCategory] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customizingProduct, setCustomizingProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [loading, setLoading] = useState(!isDemo);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isDemo) return;
    if (!supabase) { setError("O cardápio estará disponível quando a plataforma for conectada ao Supabase."); setLoading(false); return; }
    let active = true;
    async function load() {
      const { data: storeData, error: storeError } = await supabase!.from("stores").select("*").eq("slug", slug).eq("is_active", true).maybeSingle();
      if (!active) return;
      if (storeError) { setError(storeError.message); setLoading(false); return; }
      if (!storeData) { setError("Não encontramos uma loja ativa com este endereço."); setLoading(false); return; }
      setStore(storeData as Store);
      const [{ data: categoryData, error: categoryError }, { data: productData, error: productError }] = await Promise.all([
        supabase!.from("categories").select("*").eq("store_id", storeData.id).order("position"),
        supabase!.from("products").select("*").eq("store_id", storeData.id).eq("is_available", true).order("name"),
      ]);
      if (!active) return;
      if (categoryError || productError) setError(categoryError?.message ?? productError?.message ?? "Não foi possível carregar o cardápio.");
      const loadedProducts = (productData ?? []) as Product[];
      setCategories((categoryData ?? []) as Category[]);
      setProducts(loadedProducts);
      if (loadedProducts.length) {
        const productIds = loadedProducts.map((product) => product.id);
        const { data: groupData, error: groupError } = await supabase!
          .from("product_option_groups").select("*").in("product_id", productIds).order("position");
        if (!active) return;
        if (groupError) setError(groupError.message);
        const loadedGroups = (groupData ?? []) as ProductOptionGroup[];
        setOptionGroups(loadedGroups);
        if (loadedGroups.length) {
          const { data: optionData, error: optionError } = await supabase!
            .from("product_options").select("*").in("group_id", loadedGroups.map((group) => group.id)).order("position");
          if (!active) return;
          if (optionError) setError(optionError.message);
          setOptions((optionData ?? []) as ProductOption[]);
        }
      }
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [isDemo, slug]);

  const shownProducts = products.filter((product) =>
    (!activeCategory || product.category_id === activeCategory) &&
    (product.available_weekdays ?? allWeekDays).includes(todayWeekDay()) &&
    `${product.name} ${product.description ?? ""}`.toLocaleLowerCase("pt-BR").includes(searchTerm.toLocaleLowerCase("pt-BR")),
  );
  const linePrice = (line: CartLine) => line.product.price + line.choices.reduce((sum, choice) =>
    sum + choice.options.reduce((optionSum, option) => optionSum + Number(option.price_delta), 0), 0);
  const total = cart.reduce((sum, line) => sum + linePrice(line) * line.quantity, 0);
  const quantity = cart.reduce((sum, line) => sum + line.quantity, 0);
  function addProduct(product: Product, choices: ProductChoice[] = [], notes = "", addQuantity = 1) {
    const lineId = `${product.id}:${choices.flatMap((choice) => choice.options.map((option) => option.id)).sort().join(",")}:${notes.trim()}`;
    setCart((current) => {
      const existing = current.find((line) => line.lineId === lineId);
      return existing ? current.map((line) => line.lineId === lineId ? { ...line, quantity: line.quantity + addQuantity } : line) : [...current, { lineId, product, quantity: addQuantity, choices, notes: notes.trim() }];
    });
    setCartOpen(true);
  }
  function chooseProduct(product: Product) {
    if (optionGroups.some((group) => group.product_id === product.id)) setCustomizingProduct(product);
    else addProduct(product);
  }
  function changeQuantity(lineId: string, delta: number) {
    setCart((current) => current.map((line) => line.lineId === lineId ? { ...line, quantity: line.quantity + delta } : line).filter((line) => line.quantity > 0));
  }

  if (loading) return <div className="center-state"><span className="loader" /> Carregando cardápio...</div>;
  if (error || !store) return <div className="store-error"><Logo /><div><h1>Ops, não encontramos esse cardápio.</h1><p>{error || "Confira o link ou tente novamente."}</p><Link className="button button-primary" to="/">Voltar ao início</Link></div></div>;

  return <div className="menu-page">
    <header className="menu-nav"><div className="menu-nav-inner">{store.logo_url && <img className="storefront-logo" src={store.logo_url} alt={`Logo ${store.name}`} />}<span className={`menu-nav-name ${store.logo_url ? "has-store-logo" : ""}`}>{store.name}</span><button className="cart-button" onClick={() => setCartOpen(true)} aria-label="Abrir sacola"><ShoppingBag size={19} /><b>{quantity}</b></button></div></header>
    <main className="menu-main">
      <div className="menu-cover" style={{ backgroundImage: store.cover_image ? `linear-gradient(90deg,rgba(23,28,24,.78),rgba(23,28,24,.15)),url("${store.cover_image}")` : "linear-gradient(120deg,#26372d,#71866a)" }}>
      <div className="menu-cover-copy"><span className="open-badge"><span /> Aberto agora</span><h1>{store.name}</h1><p>{store.description || "Feito com carinho, servido com sabor."}</p><div className="store-meta"><span><Clock3 size={15} /> {store.delivery_time || "Tempo a combinar"}</span><span><Bike size={16} /> Entrega e retirada</span></div></div>
      </div>
      <div className="menu-content">
        <div className="menu-welcome"><div><span className="eyebrow">Uma delícia de escolha</span><h2>O que vai ser hoje?</h2></div>        <div className="menu-search"><Search size={16} /><input placeholder="Buscar no cardápio" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} /></div></div>
        <div className="category-pills"><button className={!activeCategory ? "active" : ""} onClick={() => setActiveCategory("")}>Tudo</button>{categories.map((category) => <button key={category.id} className={activeCategory === category.id ? "active" : ""} onClick={() => setActiveCategory(category.id)}>{category.name}</button>)}</div>
        <div className="menu-products">{shownProducts.filter((product) => product.is_available).map((product, index) =>
          <article className="menu-product" key={product.id}><div className="menu-product-image">{product.image_url ? <img src={product.image_url} alt={product.name} /> : <div className="image-placeholder"><UtensilsCrossed size={26} /></div>}<button className="add-product-button" onClick={() => chooseProduct(product)} aria-label={`Adicionar ${product.name}`}><Plus size={18} /></button></div><div className="menu-product-info"><span className="product-tag">{optionGroups.some((group) => group.product_id === product.id) ? "Monte do seu jeito" : index === 0 && !activeCategory ? "Queridinho da casa" : "Feito na hora"}</span><h3>{product.name}</h3><p>{product.description}</p><b>{money(product.price)}</b></div></article>)}
        </div>
        {shownProducts.length === 0 && <div className="empty-menu"><Coffee size={24} /><p>Nenhum item disponível hoje nesta categoria.</p></div>}
        <div className="menu-footer-note"><PackageCheck size={17} /> Pedido direto com a loja pelo WhatsApp</div>
      </div>
    </main>
    {quantity > 0 && !cartOpen && <button className="floating-cart" onClick={() => setCartOpen(true)}><ShoppingBag size={18} /><span>Ver sacola</span><b>{money(total)}</b></button>}
    {cartOpen && <div className="drawer-backdrop" onClick={() => setCartOpen(false)}><aside className="cart-drawer" onClick={(event) => event.stopPropagation()}><div className="drawer-header"><div><span className="eyebrow">Seu pedido</span><h2>Sacolinha <span>({quantity})</span></h2></div><button className="icon-button" onClick={() => setCartOpen(false)} aria-label="Fechar sacola"><X size={21} /></button></div>
      {cart.length === 0 ? <div className="cart-empty"><ShoppingBag size={30} /><h3>Sua sacolinha está vazia</h3><p>Escolha algo gostoso no cardápio.</p><button className="button button-primary" onClick={() => setCartOpen(false)}>Ver cardápio</button></div> : <>
        <div className="cart-lines">{cart.map((line) => <div className="cart-line" key={line.lineId}><div className="cart-line-description"><b>{line.product.name}</b>{line.choices.map((choice) => <small key={choice.group.id}>{choice.group.name}: {choice.options.map((option) => option.name).join(", ")}</small>)}{line.notes && <small>Obs.: {line.notes}</small>}<small>{money(linePrice(line))} cada</small></div><div className="quantity-control"><button onClick={() => changeQuantity(line.lineId, -1)} aria-label={`Diminuir ${line.product.name}`}><Minus size={13} /></button><span>{line.quantity}</span><button onClick={() => changeQuantity(line.lineId, 1)} aria-label={`Aumentar ${line.product.name}`}><Plus size={13} /></button></div></div>)}</div>
        <div className="cart-summary"><div><span>Subtotal</span><b>{money(total)}</b></div><small>Entrega e pagamento serão combinados com a loja.</small><button className="button button-primary button-full" onClick={() => { setCartOpen(false); setCheckoutOpen(true); }}>Continuar pedido <ArrowRight size={16} /></button></div>
      </>}</aside></div>}
    {checkoutOpen && <CheckoutModal store={store} cart={cart} total={total} isDemo={isDemo} onClose={() => setCheckoutOpen(false)} />}
    {customizingProduct && <ProductOptionsModal product={customizingProduct} groups={optionGroups.filter((group) => group.product_id === customizingProduct.id)} options={options} onClose={() => setCustomizingProduct(null)} onAdd={(choices, notes, addQuantity) => { addProduct(customizingProduct, choices, notes, addQuantity); setCustomizingProduct(null); }} />}
  </div>;
}

function ProductOptionsModal({ product, groups, options, onClose, onAdd }: {
  product: Product;
  groups: ProductOptionGroup[];
  options: ProductOption[];
  onClose: () => void;
  onAdd: (choices: ProductChoice[], notes: string, quantity: number) => void;
}) {
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [notes, setNotes] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [formError, setFormError] = useState("");
  const selectedCount = (groupId: string) => selected[groupId]?.length ?? 0;
  const selectedTotal = groups.reduce((sum, group) => {
    const selectedIds = selected[group.id] ?? [];
    return sum + options.filter((option) => selectedIds.includes(option.id)).reduce((optionSum, option) => optionSum + Number(option.price_delta), 0);
  }, 0);
  function chooseOption(group: ProductOptionGroup, optionId: string) {
    setFormError("");
    const currentIds = selected[group.id] ?? [];
    if (group.max_choices === 1) {
      setSelected((current) => ({ ...current, [group.id]: currentIds.includes(optionId) ? [] : [optionId] }));
      return;
    }
    if (currentIds.includes(optionId)) {
      setSelected((current) => ({ ...current, [group.id]: currentIds.filter((id) => id !== optionId) }));
      return;
    }
    if (currentIds.length >= group.max_choices) {
      setFormError(`Escolha até ${group.max_choices} opções em ${group.name}.`);
      return;
    }
    setSelected((current) => ({ ...current, [group.id]: [...currentIds, optionId] }));
  }
  function submit(event: React.FormEvent) {
    event.preventDefault();
    const missing = groups.find((group) => selectedCount(group.id) < group.min_choices);
    if (missing) { setFormError(`Escolha pelo menos ${missing.min_choices} opção(ões) em ${missing.name}.`); return; }
    const choices = groups.map((group) => ({
      group,
      options: options.filter((option) => (selected[group.id] ?? []).includes(option.id)),
    })).filter((choice) => choice.options.length > 0);
    onAdd(choices, notes, quantity);
  }
  return <div className="modal-backdrop" onClick={onClose}><section className="options-modal" onClick={(event) => event.stopPropagation()}>
    <div className="options-modal-heading"><button className="icon-button" onClick={onClose} aria-label="Voltar ao cardápio"><ArrowLeft size={19} /></button><div><span className="eyebrow">Personalize seu pedido</span><h2>{product.name}</h2></div></div>
    <div className="options-product-summary">{product.description && <p>{product.description}</p>}<b>Base {money(product.price)}</b></div>
    <form onSubmit={submit} className="options-form">
      <div className="option-groups-list">{groups.map((group) => {
        const groupOptions = options.filter((option) => option.group_id === group.id && option.is_available).sort((a, b) => a.position - b.position);
        const singleChoice = group.max_choices === 1;
        return <section className="option-group" key={group.id}>
          <div className="option-group-heading"><div><h3>{group.name}</h3><span>{group.min_choices === 0 ? `Escolha até ${group.max_choices} opções` : `Escolha ${group.min_choices === group.max_choices ? group.min_choices : `de ${group.min_choices} a ${group.max_choices}`} ${group.max_choices === 1 ? "opção" : "opções"}`}</span></div><b className={group.min_choices > 0 ? "option-required" : "option-optional"}>{group.min_choices > 0 ? "OBRIGATÓRIO" : "OPCIONAL"}</b></div>
          <div className="option-choices">{groupOptions.map((option) => {
            const checked = (selected[group.id] ?? []).includes(option.id);
            return <label className={`option-choice ${checked ? "selected" : ""}`} key={option.id}>
              <span className="option-choice-name">{option.name}</span><span className="option-choice-price">{Number(option.price_delta) > 0 ? `+${money(Number(option.price_delta))}` : "+ R$ 0,00"}</span>
              <input type={singleChoice ? "radio" : "checkbox"} name={`group-${group.id}`} checked={checked} onChange={() => chooseOption(group, option.id)} />
              <span className={`option-choice-control ${singleChoice ? "radio-control" : ""}`}>{checked && <Check size={12} />}</span>
            </label>;
          })}{group.min_choices === 0 && singleChoice && <label className={`option-choice ${!selected[group.id]?.length ? "selected" : ""}`}><span className="option-choice-name">Sem {group.name.toLocaleLowerCase("pt-BR")}</span><span className="option-choice-price">Sem custo adicional</span><input type="radio" name={`group-${group.id}`} checked={!selected[group.id]?.length} onChange={() => setSelected((current) => ({ ...current, [group.id]: [] }))} /><span className="option-choice-control radio-control">{!selected[group.id]?.length && <Check size={12} />}</span></label>}</div>
        </section>;
      })}</div>
      <label className="options-notes">Observações<textarea maxLength={300} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Ex.: sem maionese, sem salada, ponto da carne..." /></label>
      {formError && <p className="form-error">{formError}</p>}
      <div className="options-modal-footer"><div className="options-quantity"><button type="button" onClick={() => setQuantity((current) => Math.max(1, current - 1))} aria-label="Diminuir quantidade"><Minus size={15} /></button><span>{quantity}</span><button type="button" onClick={() => setQuantity((current) => current + 1)} aria-label="Aumentar quantidade"><Plus size={15} /></button></div><button className="button button-primary" type="submit">Adicionar {money((product.price + selectedTotal) * quantity)} <ShoppingBag size={16} /></button></div>
    </form>
  </section></div>;
}

function CheckoutModal({ store, cart, total, isDemo, onClose }: { store: Store; cart: CartLine[]; total: number; isDemo: boolean; onClose: () => void }) {
  const [name, setName] = useState("");
  const [service, setService] = useState("Entrega");
  const [address, setAddress] = useState("");
  const [payment, setPayment] = useState("Pix");
  const [formError, setFormError] = useState("");
  const pickupAddress = store.address?.trim() ?? "";
  function sendOrder(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) { setFormError("Informe seu nome para a loja identificar o pedido."); return; }
    if (isDemo) { setFormError("Demonstração: nenhum pedido foi enviado ao WhatsApp."); return; }
    if (!store.whatsapp || store.whatsapp.replace(/\D/g, "").length < 10) { setFormError("Esta loja ainda não configurou um WhatsApp válido. Avise o estabelecimento."); return; }
    if (service === "Entrega" && !address.trim()) { setFormError("Informe o endereço de entrega."); return; }
    if (service === "Retirada no local" && !pickupAddress) { setFormError("A loja ainda não cadastrou o endereço para retirada. Entre em contato com o estabelecimento."); return; }
    const lines = cart.flatMap((line) => [
      `• ${line.quantity}x ${line.product.name} — ${money((line.product.price + line.choices.reduce((sum, choice) => sum + choice.options.reduce((optionSum, option) => optionSum + Number(option.price_delta), 0), 0)) * line.quantity)}`,
      ...line.choices.map((choice) => `   ${choice.group.name}: ${choice.options.map((option) => option.name).join(", ")}`),
      ...(line.notes ? [`   Observação: ${line.notes}`] : []),
    ]);
    const message = [`Olá, ${store.name}! Quero fazer um pedido:`, "", ...lines, "", `*Total dos itens: ${money(total)}*`, `*Nome:* ${name.trim()}`, `*Receber como:* ${service}`, ...(service === "Entrega" ? [`*Endereço de entrega:* ${address.trim()}`] : [`*Endereço para retirada:* ${pickupAddress}`]), `*Pagamento:* ${payment}`, "", "Me confirma, por favor?"].join("\n");
    window.open(`https://wa.me/${store.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
    onClose();
  }
  return <div className="modal-backdrop" onClick={onClose}><section className="checkout-modal" onClick={(event) => event.stopPropagation()}><div className="drawer-header"><div><span className="eyebrow">Só mais um minutinho</span><h2>Como vamos entregar?</h2></div><button className="icon-button" onClick={onClose} aria-label="Fechar"><X size={21} /></button></div><form onSubmit={sendOrder} className="checkout-form">
    <label>Seu nome<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Como podemos te chamar?" /></label>
    <label>Como prefere receber?<select value={service} onChange={(event) => setService(event.target.value)}><option>Entrega</option><option>Retirada no local</option></select></label>
    {service === "Entrega" && <label>Endereço de entrega<input value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Rua, número, bairro e complemento" /></label>}
    {service === "Retirada no local" && <div className="pickup-address"><MapPin size={17} /><div><b>Endereço para retirada</b><span>{pickupAddress || "A loja ainda não cadastrou o endereço. Entre em contato com o estabelecimento."}</span></div></div>}
    <label>Forma de pagamento<select value={payment} onChange={(event) => setPayment(event.target.value)}><option>Pix</option><option>Dinheiro</option><option>Cartão de crédito</option><option>Cartão de débito</option></select></label>
    {formError && <p className="form-error">{formError}</p>}
    <div className="checkout-total"><span>Total dos itens</span><b>{money(total)}</b></div>
    <button className="button button-primary button-full" type="submit">Enviar pedido pelo WhatsApp <ArrowRight size={17} /></button><small className="checkout-note"><LockKeyhole size={13} /> Você confirma o pedido direto com o estabelecimento.</small>
  </form></section></div>;
}

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!supabase) { setError("O acesso ainda não foi configurado. Adicione as credenciais do Supabase no arquivo .env.local e reinicie o servidor."); return; }
    setBusy(true);
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (authError) { setError("Não foi possível entrar. Verifique seu e-mail e senha."); return; }
    navigate("/admin");
  }
  return <div className="login-page"><div className="login-visual"><div className="login-visual-image" /><div className="login-visual-content"><Logo inverse /><div className="login-quote"><span>✳</span><h2>O seu cuidado<br />também merece<br /><em>ser visto.</em></h2><p>Um lugar simples para deixar sua marca crescer.</p></div><span className="login-visual-foot">Wantfood · Feito para quem alimenta a cidade</span></div></div>
    <main className="login-main"><Link className="back-home" to="/"><ArrowLeft size={17} /> Voltar ao início</Link><div className="login-box"><span className="eyebrow">Painel da sua loja</span><h1>Que bom ter<br />você <span>por aqui.</span></h1><p>Acesse sua conta para cuidar do seu cardápio.</p><form onSubmit={signIn} className="login-form"><label>E-mail<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@sualoja.com.br" /></label><label>Senha<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Sua senha" /></label>{error && <p className="form-error">{error}</p>}<button className="button button-primary button-full" type="submit" disabled={busy}>{busy ? "Entrando..." : "Entrar no painel"} <ArrowRight size={17} /></button></form><div className="login-help"><CircleHelp size={15} /> Ainda não tem acesso? <a href="mailto:Thuliocosta8@gmail.com">Fale com a gente</a></div><div className="login-safety"><ShieldCheck size={17} /> Seus dados protegidos com acesso seguro</div></div><div className="login-footer">© 2026 Wantfood</div></main>
  </div>;
}

function AdminPage() {
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [store, setStore] = useState<Store | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [optionGroups, setOptionGroups] = useState<ProductOptionGroup[]>([]);
  const [options, setOptions] = useState<ProductOption[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState("");
  const [pageError, setPageError] = useState("");
  const [busy, setBusy] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showNewStore, setShowNewStore] = useState(false);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [categoryFormName, setCategoryFormName] = useState("");
  const [formName, setFormName] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formCategoryId, setFormCategoryId] = useState("");
  const [formWeekdays, setFormWeekdays] = useState<number[]>(allWeekDays);
  const [formImageFile, setFormImageFile] = useState<File | null>(null);
  const [formImagePreview, setFormImagePreview] = useState("");
  const [removeProductImage, setRemoveProductImage] = useState(false);
  const [storeLogoFile, setStoreLogoFile] = useState<File | null>(null);
  const [storeLogoPreview, setStoreLogoPreview] = useState("");
  const [removeStoreLogo, setRemoveStoreLogo] = useState(false);
  const [storeCoverFile, setStoreCoverFile] = useState<File | null>(null);
  const [storeCoverPreview, setStoreCoverPreview] = useState("");
  const [removeStoreCover, setRemoveStoreCover] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [savingStore, setSavingStore] = useState(false);
  const [editingOptionsProduct, setEditingOptionsProduct] = useState<Product | null>(null);
  const [optionFormGroups, setOptionFormGroups] = useState<EditableGroup[]>([]);
  const [savingOptions, setSavingOptions] = useState(false);
  const [notice, setNotice] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!formImagePreview.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(formImagePreview);
  }, [formImagePreview]);

  useEffect(() => {
    if (!storeLogoPreview.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(storeLogoPreview);
  }, [storeLogoPreview]);

  useEffect(() => {
    if (!storeCoverPreview.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(storeCoverPreview);
  }, [storeCoverPreview]);

  useEffect(() => {
    if (!supabase) { setBusy(false); setPageError("Conecte o projeto ao Supabase para habilitar o painel."); return; }
    let active = true;
    async function load() {
      const { data: authData, error: authError } = await supabase!.auth.getUser();
      if (!active) return;
      if (authError || !authData.user) { setBusy(false); navigate("/login"); return; }
      setUser({ id: authData.user.id, email: authData.user.email });
      const { data: profileData, error: profileError } = await supabase!.from("profiles").select("role,store_id").eq("id", authData.user.id).maybeSingle();
      if (!active) return;
      if (profileError || !profileData) { setPageError("Seu usuário ainda não possui um perfil administrativo. Peça ao administrador master para configurar o acesso."); setBusy(false); return; }
      const currentProfile = profileData as Profile;
      setProfile(currentProfile);
      if (currentProfile.role === "master") {
        const { data, error: storesError } = await supabase!.from("stores").select("*").order("name");
        if (storesError) setPageError(storesError.message);
        const availableStores = (data ?? []) as Store[];
        setStores(availableStores);
        setSelectedStoreId(availableStores[0]?.id ?? "");
        setStore(availableStores[0] ?? null);
        setStoreLogoPreview(availableStores[0]?.logo_url ?? "");
        setStoreCoverPreview(availableStores[0]?.cover_image ?? "");
        if (availableStores[0]) await loadStoreData(availableStores[0].id, activeCheck);
      } else if (currentProfile.store_id) {
        const { data, error: storeError } = await supabase!.from("stores").select("*").eq("id", currentProfile.store_id).maybeSingle();
        if (storeError || !data) setPageError(storeError?.message ?? "A loja vinculada não foi encontrada.");
        else { setStore(data as Store); setStoreLogoPreview((data as Store).logo_url ?? ""); setStoreCoverPreview((data as Store).cover_image ?? ""); setStores([data as Store]); setSelectedStoreId(data.id); await loadStoreData(data.id, activeCheck); }
      } else {
        setPageError("Seu perfil de administrador ainda não está associado a uma loja.");
      }
      if (active) setBusy(false);
    }
    const activeCheck = () => active;
    void load();
    return () => { active = false; };
  }, [navigate]);

  async function loadStoreData(storeId: string, isActive: () => boolean) {
    if (!supabase) return;
    const [{ data: productData, error: productError }, { data: categoryData, error: categoryError }, { data: groupData, error: groupError }, { data: optionData, error: optionError }] = await Promise.all([
      supabase.from("products").select("*").eq("store_id", storeId).order("name"),
      supabase.from("categories").select("*").eq("store_id", storeId).order("position"),
      supabase.from("product_option_groups").select("*").eq("store_id", storeId).order("position"),
      supabase.from("product_options").select("*").eq("store_id", storeId).order("position"),
    ]);
    if (!isActive()) return;
    if (productError || categoryError || groupError || optionError) setPageError(productError?.message ?? categoryError?.message ?? groupError?.message ?? optionError?.message ?? "");
    setProducts(((productData ?? []) as Product[]).map((product) => ({ ...product, available_weekdays: product.available_weekdays ?? allWeekDays })));
    setCategories((categoryData ?? []) as Category[]);
    setOptionGroups((groupData ?? []) as ProductOptionGroup[]);
    setOptions((optionData ?? []) as ProductOption[]);
  }

  async function chooseStore(storeId: string) {
    const selected = stores.find((item) => item.id === storeId) ?? null;
    setSelectedStoreId(storeId);
    setStore(selected);
    setStoreLogoFile(null);
    setStoreLogoPreview(selected?.logo_url ?? "");
    setRemoveStoreLogo(false);
    setStoreCoverFile(null);
    setStoreCoverPreview(selected?.cover_image ?? "");
    setRemoveStoreCover(false);
    setPageError("");
    if (storeId) await loadStoreData(storeId, () => true);
  }

  async function toggleAvailability(product: Product) {
    if (!supabase) return;
    const { error } = await supabase.from("products").update({ is_available: !product.is_available }).eq("id", product.id);
    if (error) { setPageError(`Não foi possível atualizar o produto: ${error.message}`); return; }
    setProducts((current) => current.map((item) => item.id === product.id ? { ...item, is_available: !item.is_available } : item));
    setNotice(`${product.name} ${product.is_available ? "pausado" : "disponível"} no cardápio.`);
    window.setTimeout(() => setNotice(""), 3000);
  }

  function openProductForm(product?: Product) {
    setPageError("");
    setEditingProduct(product ?? null);
    setFormName(product?.name ?? "");
    setFormPrice(product ? String(product.price).replace(".", ",") : "");
    setFormDescription(product?.description ?? "");
    setFormCategoryId(product?.category_id ?? categories[0]?.id ?? "");
    setFormWeekdays(product?.available_weekdays ?? allWeekDays);
    setFormImageFile(null);
    setFormImagePreview(product?.image_url ?? "");
    setRemoveProductImage(false);
    setShowNew(true);
  }

  async function saveProduct(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase || !store) return;
    const price = Number(formPrice.replace(",", "."));
    if (!Number.isFinite(price) || price <= 0) { setPageError("Informe um preço maior que zero."); return; }
    if (formWeekdays.length === 0) { setPageError("Selecione ao menos um dia de disponibilidade."); return; }
    const values = {
      category_id: formCategoryId || categories[0]?.id || null,
      name: formName.trim(),
      description: formDescription.trim() || null,
      price,
      available_weekdays: [...formWeekdays].sort((a, b) => a - b),
    };
    const productId = editingProduct?.id ?? crypto.randomUUID();
    let uploadedImage: Awaited<ReturnType<typeof uploadStoreImage>> | null = null;
    setSavingProduct(true);
    setPageError("");
    try {
      if (formImageFile) uploadedImage = await uploadStoreImage(store.id, "products", formImageFile, productId);
      const imageUrl = uploadedImage?.publicUrl ?? (removeProductImage ? null : editingProduct?.image_url ?? null);
      const result = editingProduct
        ? await supabase.from("products").update({ ...values, image_url: imageUrl }).eq("id", editingProduct.id).select("*").single()
        : await supabase.from("products").insert({ ...values, id: productId, image_url: imageUrl, store_id: store.id, is_available: true }).select("*").single();
      if (result.error) {
        if (uploadedImage) await supabase.storage.from("delyfood-images").remove([uploadedImage.path]);
        throw new Error(result.error.message);
      }
      const savedProduct = result.data as Product;
      if ((uploadedImage || removeProductImage) && editingProduct?.image_url) {
        try { await removeStoreImage(editingProduct.image_url); }
        catch { setNotice("Produto salvo; a foto anterior não pôde ser removida do armazenamento."); }
      }
      setProducts((current) => (editingProduct
        ? current.map((item) => item.id === savedProduct.id ? savedProduct : item)
        : [...current, savedProduct]).sort((a, b) => a.name.localeCompare(b.name, "pt-BR")));
      setShowNew(false);
      setEditingProduct(null);
      setFormName(""); setFormPrice(""); setFormDescription(""); setFormCategoryId(""); setFormWeekdays(allWeekDays);
      setFormImageFile(null); setFormImagePreview(""); setRemoveProductImage(false);
      if (!notice) setNotice(editingProduct ? "Produto atualizado." : "Produto adicionado ao cardápio.");
      window.setTimeout(() => setNotice(""), 3500);
    } catch (error) {
      setPageError(`Não foi possível salvar o produto: ${error instanceof Error ? error.message : "erro inesperado"}`);
    } finally {
      setSavingProduct(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (!supabase || !window.confirm(`Remover "${product.name}" do cardápio?`)) return;
    const { error } = await supabase.from("products").delete().eq("id", product.id);
    if (error) { setPageError(`Não foi possível remover o produto: ${error.message}`); return; }
    setProducts((current) => current.filter((item) => item.id !== product.id));
    setNotice("Produto removido do cardápio.");
    window.setTimeout(() => setNotice(""), 3000);
  }

  function openOptionsEditor(product: Product) {
    setPageError("");
    setEditingOptionsProduct(product);
    setOptionFormGroups(optionGroups.filter((group) => group.product_id === product.id).map((group) => ({
      id: group.id,
      name: group.name,
      min_choices: group.min_choices,
      max_choices: group.max_choices,
      position: group.position,
      options: options.filter((option) => option.group_id === group.id).map((option) => ({
        id: option.id,
        name: option.name,
        price_delta: Number(option.price_delta),
        is_available: option.is_available,
        position: option.position,
      })),
    })));
  }

  function updateOptionGroup(index: number, updates: Partial<EditableGroup>) {
    setOptionFormGroups((current) => current.map((group, groupIndex) => groupIndex === index ? { ...group, ...updates } : group));
  }

  function updateOptionChoice(groupIndex: number, optionIndex: number, updates: Partial<EditableOption>) {
    setOptionFormGroups((current) => current.map((group, index) => index === groupIndex
      ? { ...group, options: group.options.map((option, choiceIndex) => choiceIndex === optionIndex ? { ...option, ...updates } : option) }
      : group));
  }

  async function saveProductOptions(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase || !store || !editingOptionsProduct) return;
    for (const [index, group] of optionFormGroups.entries()) {
      if (!group.name.trim()) { setPageError(`Informe o nome do grupo ${index + 1}.`); return; }
      if (!Number.isInteger(group.min_choices) || !Number.isInteger(group.max_choices) || group.min_choices < 0 || group.max_choices < 1 || group.min_choices > group.max_choices) {
        setPageError(`Revise o mínimo e o máximo de escolhas em "${group.name}".`);
        return;
      }
      if (group.min_choices > group.options.length) { setPageError(`"${group.name}" exige mais opções do que as cadastradas.`); return; }
      if (group.options.some((option) => !option.name.trim() || !Number.isFinite(option.price_delta) || option.price_delta < 0)) {
        setPageError(`Revise os nomes e preços adicionais em "${group.name}".`);
        return;
      }
    }

    setSavingOptions(true);
    setPageError("");
    try {
      const savedGroups: ProductOptionGroup[] = [];
      const savedOptions: ProductOption[] = [];
      for (const [groupIndex, group] of optionFormGroups.entries()) {
        const groupValues = {
          product_id: editingOptionsProduct.id,
          store_id: store.id,
          name: group.name.trim(),
          min_choices: group.min_choices,
          max_choices: group.max_choices,
          position: groupIndex,
        };
        const groupResult = group.id
          ? await supabase.from("product_option_groups").update(groupValues).eq("id", group.id).select("*").single()
          : await supabase.from("product_option_groups").insert(groupValues).select("*").single();
        if (groupResult.error) throw new Error(groupResult.error.message);
        const savedGroup = groupResult.data as ProductOptionGroup;
        savedGroups.push(savedGroup);

        for (const [optionIndex, option] of group.options.entries()) {
          const optionValues = {
            group_id: savedGroup.id,
            store_id: store.id,
            name: option.name.trim(),
            price_delta: option.price_delta,
            is_available: option.is_available,
            position: optionIndex,
          };
          const optionResult = option.id
            ? await supabase.from("product_options").update(optionValues).eq("id", option.id).select("*").single()
            : await supabase.from("product_options").insert(optionValues).select("*").single();
          if (optionResult.error) throw new Error(optionResult.error.message);
          savedOptions.push(optionResult.data as ProductOption);
        }
      }

      const editedGroupIds = new Set(optionFormGroups.flatMap((group) => group.id ? [group.id] : []));
      const removedGroups = optionGroups.filter((group) => group.product_id === editingOptionsProduct.id && !editedGroupIds.has(group.id));
      const editedOptionIds = new Set(optionFormGroups.flatMap((group) => group.options.flatMap((option) => option.id ? [option.id] : [])));
      const removedOptions = options.filter((option) => option.group_id && optionGroups.some((group) => group.id === option.group_id && group.product_id === editingOptionsProduct.id) && !editedOptionIds.has(option.id));
      for (const option of removedOptions) {
        const { error } = await supabase.from("product_options").delete().eq("id", option.id).eq("store_id", store.id);
        if (error) throw new Error(error.message);
      }
      for (const group of removedGroups) {
        const { error } = await supabase.from("product_option_groups").delete().eq("id", group.id).eq("store_id", store.id);
        if (error) throw new Error(error.message);
      }

      setOptionGroups((current) => [...current.filter((group) => group.product_id !== editingOptionsProduct.id), ...savedGroups]);
      setOptions((current) => [
        ...current.filter((option) => !optionGroups.some((group) => group.id === option.group_id && group.product_id === editingOptionsProduct.id)),
        ...savedOptions,
      ]);
      setEditingOptionsProduct(null);
      setOptionFormGroups([]);
      setNotice("Opções do produto salvas.");
      window.setTimeout(() => setNotice(""), 3000);
    } catch (error) {
      setPageError(`Não foi possível salvar todas as opções: ${error instanceof Error ? error.message : "erro inesperado"}. Confira os dados e tente novamente.`);
    } finally {
      setSavingOptions(false);
    }
  }

  async function saveCategory(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase || !store) return;
    const name = categoryFormName.trim();
    if (!name) return;
    const { data, error } = await supabase.from("categories").insert({
      store_id: store.id,
      name,
      position: categories.length,
    }).select("*").single();
    if (error) { setPageError(`Não foi possível criar a categoria: ${error.message}`); return; }
    setCategories((current) => [...current, data as Category]);
    setCategoryFormName("");
    setShowNewCategory(false);
    setNotice("Categoria adicionada.");
    window.setTimeout(() => setNotice(""), 3000);
  }

  async function deleteCategory(category: Category) {
    if (!supabase || !window.confirm(`Remover a categoria "${category.name}"? Os produtos continuarão no cardápio sem categoria.`)) return;
    const { error } = await supabase.from("categories").delete().eq("id", category.id);
    if (error) { setPageError(`Não foi possível remover a categoria: ${error.message}`); return; }
    setCategories((current) => current.filter((item) => item.id !== category.id));
    setProducts((current) => current.map((product) => product.category_id === category.id ? { ...product, category_id: null } : product));
    setNotice("Categoria removida.");
    window.setTimeout(() => setNotice(""), 3000);
  }

  async function createStore(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    const formData = new FormData(event.currentTarget);
    const values = {
      name: String(formData.get("name")).trim(),
      slug: String(formData.get("slug")).trim().toLowerCase(),
      whatsapp: String(formData.get("whatsapp")).replace(/\D/g, ""),
      description: String(formData.get("description")).trim() || null,
    };
    if (values.whatsapp.length < 10) { setPageError("Informe um WhatsApp com DDD e pelo menos 10 dígitos."); return; }
    const { data, error } = await supabase.from("stores").insert(values).select("*").single();
    if (error) { setPageError(`Não foi possível criar a loja: ${error.message}`); return; }
    const newStore = data as Store;
    setStores((current) => [...current, newStore].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")));
    setStore(newStore);
    setStoreLogoPreview(newStore.logo_url ?? "");
    setStoreCoverPreview(newStore.cover_image ?? "");
    setStoreLogoFile(null);
    setRemoveStoreLogo(false);
    setStoreCoverFile(null);
    setRemoveStoreCover(false);
    setSelectedStoreId(newStore.id);
    await loadStoreData(newStore.id, () => true);
    setShowNewStore(false);
    setNotice("Loja criada. Agora associe o administrador pelo Supabase.");
    window.setTimeout(() => setNotice(""), 4500);
  }

  async function saveStore(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !store) return;
    const formData = new FormData(event.currentTarget);
    const updates = {
      name: String(formData.get("name")).trim(),
      whatsapp: String(formData.get("whatsapp")).replace(/\D/g, ""),
      description: String(formData.get("description")).trim(),
      address: String(formData.get("address")).trim() || null,
      delivery_time: String(formData.get("delivery_time")).trim(),
    };
    let uploadedLogo: Awaited<ReturnType<typeof uploadStoreImage>> | null = null;
    let uploadedCover: Awaited<ReturnType<typeof uploadStoreImage>> | null = null;
    setSavingStore(true);
    setPageError("");
    try {
      if (storeLogoFile) uploadedLogo = await uploadStoreImage(store.id, "branding", storeLogoFile);
      const logoUrl = uploadedLogo?.publicUrl ?? (removeStoreLogo ? null : store.logo_url);
      if (storeCoverFile) uploadedCover = await uploadStoreImage(store.id, "branding", storeCoverFile);
      const coverUrl = uploadedCover?.publicUrl ?? (removeStoreCover ? null : store.cover_image);
      const { data, error } = await supabase.from("stores").update({ ...updates, logo_url: logoUrl, cover_image: coverUrl }).eq("id", store.id).select("*").single();
      if (error) throw new Error(error.message);
      const savedStore = data as Store;
      if ((uploadedLogo || removeStoreLogo) && store.logo_url) {
        try { await removeStoreImage(store.logo_url); }
        catch { setNotice("Dados salvos; a logo anterior não pôde ser removida do armazenamento."); }
      }
      if ((uploadedCover || removeStoreCover) && store.cover_image) {
        try { await removeStoreImage(store.cover_image); }
        catch { setNotice("Dados salvos; o banner anterior não pôde ser removido do armazenamento."); }
      }
      setStore(savedStore);
      setStores((current) => current.map((item) => item.id === store.id ? savedStore : item));
      setStoreLogoFile(null);
      setStoreLogoPreview(savedStore.logo_url ?? "");
      setRemoveStoreLogo(false);
      setStoreCoverFile(null);
      setStoreCoverPreview(savedStore.cover_image ?? "");
      setRemoveStoreCover(false);
      if (!notice) setNotice("Configurações da loja salvas.");
      window.setTimeout(() => setNotice(""), 3500);
    } catch (error) {
      const uploadedPaths = [uploadedLogo?.path, uploadedCover?.path].filter((path): path is string => Boolean(path));
      const { error: cleanupError } = uploadedPaths.length
        ? await supabase.storage.from("delyfood-images").remove(uploadedPaths)
        : { error: null };
      setPageError(`Não foi possível salvar as configurações: ${error instanceof Error ? error.message : "erro inesperado"}${cleanupError ? ` Também não foi possível limpar as novas imagens: ${cleanupError.message}` : ""}`);
    } finally {
      setSavingStore(false);
    }
  }

  async function signOut() { if (supabase) await supabase.auth.signOut(); navigate("/login"); }
  const availableCount = products.filter((item) => item.is_available).length;
  const categoryName = (id: string | null) => categories.find((item) => item.id === id)?.name ?? "Sem categoria";

  if (busy) return <div className="center-state"><span className="loader" /> Carregando painel...</div>;
  return <div className="admin-layout">
    <aside className="admin-sidebar"><div className="admin-brand"><Logo /><span className="workspace-label">PAINEL DE GESTÃO</span></div><div className="admin-side-content"><span className="side-overline">MENU</span><a className="side-link active" href="#visao-geral"><StoreIcon size={18} /> Visão geral</a><a className="side-link" href="#meu-cardapio"><UtensilsCrossed size={18} /> Meu cardápio</a><a className="side-link" href="#configuracoes"><Settings2 size={18} /> Configurações</a><div className="sidebar-help"><div className="help-mark"><CircleHelp size={19} /></div><b>Precisa de ajuda?</b><p>Estamos aqui para você e seu negócio.</p><a href="mailto:Thuliocosta8@gmail.com">Falar com suporte <ArrowRight size={14} /></a></div></div><button className="sidebar-logout" onClick={signOut}><LogOut size={17} /> Sair da conta</button></aside>
    <main className="admin-main">
      <header className="admin-topbar"><div><span className="admin-breadcrumb">Workspace <ChevronDown size={14} /> <b>Painel</b></span></div><div className="admin-user"><div className="user-avatar">{user?.email?.[0]?.toUpperCase() ?? "D"}</div><div><b>{user?.email?.split("@")[0] ?? "Admin"}</b><small>{profile?.role === "master" ? "Administrador master" : "Administrador da loja"}</small></div><button className="icon-button mobile-logout" aria-label="Sair" onClick={signOut}><LogOut size={17} /></button></div></header>
      <div className="admin-content">
        {profile?.role === "master" && <div className="master-banner"><ShieldCheck size={18} /><span>Você está no <b>painel master</b>. Gerencie as lojas da plataforma com responsabilidade.</span></div>}
        {pageError && <div className="admin-alert"><CircleHelp size={18} /><span>{pageError}</span></div>}
        <section className="admin-welcome" id="visao-geral"><div><span className="eyebrow">Seu espaço de gestão</span><h1>Bom dia, <span>{store?.name || "Wantfood"}.</span></h1><p>Deixe tudo pronto para o próximo pedido chegar.</p></div><div className="admin-welcome-actions">{profile?.role === "master" && <><select value={selectedStoreId} onChange={(event) => void chooseStore(event.target.value)} aria-label="Selecionar estabelecimento"><option value="">Selecione uma loja</option>{stores.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select><button className="button button-primary button-small" onClick={() => { setPageError(""); setShowNewStore(true); }}><Plus size={15} /> Nova loja</button></>}<Link className="button button-dark button-small" to={store ? `/cardapio/${store.slug}` : "/"} target="_blank">Ver meu cardápio <ArrowRight size={15} /></Link></div></section>
        <div className="admin-stats"><article className="stat-card"><span className="stat-icon stat-orange"><ShoppingBag size={19} /></span><small>Produtos no cardápio</small><b>{products.length}</b><span className="stat-foot">Itens cadastrados</span></article><article className="stat-card"><span className="stat-icon stat-green"><Check size={19} /></span><small>Disponíveis agora</small><b>{availableCount}</b><span className="stat-foot">Visíveis para os clientes</span></article><article className="stat-card"><span className="stat-icon stat-cream"><LayersIcon /></span><small>Categorias</small><b>{categories.length}</b><span className="stat-foot">Organização do cardápio</span></article></div>
        <section className="admin-card" id="meu-cardapio"><div className="admin-card-heading"><div><span className="eyebrow">A vitrine da sua loja</span><h2>Meu cardápio</h2><p>Atualize seus produtos e disponibilidade.</p></div><button className="button button-primary button-small" onClick={() => openProductForm()} disabled={!store}><Plus size={16} /> Novo produto</button></div>
          <div className="product-table-wrap"><table className="product-table"><thead><tr><th>PRODUTO</th><th>CATEGORIA</th><th>PREÇO</th><th>DISPONIBILIDADE</th><th>AÇÕES</th></tr></thead><tbody>{products.map((product) => <tr key={product.id}><td><div className="table-product">{product.image_url ? <img src={product.image_url} alt="" /> : <span className="table-product-placeholder"><UtensilsCrossed size={16} /></span>}<div><b>{product.name}</b><small>{product.description || "Sem descrição"}</small><small className="product-days">Dias: {(product.available_weekdays ?? allWeekDays).map((dayId) => weekDays.find((day) => day.id === dayId)?.short).filter(Boolean).join(", ")}</small></div></div></td><td><span className="category-label">{categoryName(product.category_id)}</span></td><td><b>{money(product.price)}</b></td><td><button className={`availability ${product.is_available ? "is-available" : ""}`} onClick={() => void toggleAvailability(product)} disabled={!store}><span />{product.is_available ? "Disponível" : "Pausado"}</button></td><td><div className="row-actions"><button className="icon-button" aria-label={`Opções de ${product.name}`} title="Configurar escolhas" onClick={() => openOptionsEditor(product)}><Settings2 size={14} /></button><button className="icon-button" aria-label={`Editar ${product.name}`} onClick={() => openProductForm(product)}><Pencil size={14} /></button><button className="icon-button danger-action" aria-label={`Remover ${product.name}`} onClick={() => void deleteProduct(product)}><Trash2 size={14} /></button></div></td></tr>)}</tbody></table>
          {products.length === 0 && <div className="empty-admin"><UtensilsCrossed size={25} /><b>Seu cardápio começa aqui</b><span>Adicione o primeiro produto para sua loja aparecer.</span><button className="button button-primary button-small" onClick={() => openProductForm()} disabled={!store}><Plus size={15} /> Adicionar produto</button></div>}
          </div>
          <div className="category-manager"><div><b>Categorias do cardápio</b><small>Organize seus produtos em seções fáceis de encontrar.</small></div><div className="category-manager-items">{categories.map((category) => <span className="category-chip" key={category.id}>{category.name}<button aria-label={`Remover categoria ${category.name}`} onClick={() => void deleteCategory(category)}><X size={12} /></button></span>)}<button className="category-add" onClick={() => { setPageError(""); setShowNewCategory(true); }} disabled={!store}><Plus size={14} /> Nova categoria</button></div></div>
        </section>
        {store && <section className="admin-card settings-card" id="configuracoes">
          <div className="admin-card-heading"><div><span className="eyebrow">Informações da vitrine</span><h2>Configurações da loja</h2><p>São essas informações que seus clientes vão encontrar.</p></div></div>
          <form className="settings-form" onSubmit={(event) => void saveStore(event)}>
            <div className="settings-description settings-image-field"><span className="settings-field-label">Banner do cardápio</span>
              <span className="upload-hint">JPG, PNG ou WEBP · até 5 MB</span>
              <div className="store-cover-picker">
                <div className="store-cover-preview">{storeCoverPreview ? <img src={storeCoverPreview} alt="Prévia do banner da loja" /> : <div><ImageIcon size={24} /><span>Nenhum banner selecionado</span></div>}</div>
                <div className="store-logo-actions">
                  <label className="button button-dark button-small upload-button"><ImageIcon size={15} />{storeCoverFile ? "Trocar banner" : "Escolher banner"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file) { setStoreCoverFile(file); setStoreCoverPreview(URL.createObjectURL(file)); setRemoveStoreCover(false); } event.currentTarget.value = ""; }} /></label>
                  {(storeCoverPreview || store.cover_image) && <button className="remove-image-button" type="button" onClick={() => { setStoreCoverFile(null); setStoreCoverPreview(""); setRemoveStoreCover(true); }}>Remover banner</button>}
                </div>
              </div>
            </div>
            <div className="settings-description settings-image-field"><span className="settings-field-label">Logo do restaurante</span>
              <span className="upload-hint">JPG, PNG ou WEBP · até 5 MB</span>
              <div className="store-logo-picker">
                <div className="store-logo-preview">{storeLogoPreview ? <img src={storeLogoPreview} alt="Prévia da logo da loja" /> : <StoreIcon size={28} />}</div>
                <div className="store-logo-actions">
                  <label className="button button-dark button-small upload-button"><ImageIcon size={15} />{storeLogoFile ? "Trocar arquivo" : "Escolher logo"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file) { setStoreLogoFile(file); setStoreLogoPreview(URL.createObjectURL(file)); setRemoveStoreLogo(false); } event.currentTarget.value = ""; }} /></label>
                  {(storeLogoPreview || store.logo_url) && <button className="remove-image-button" type="button" onClick={() => { setStoreLogoFile(null); setStoreLogoPreview(""); setRemoveStoreLogo(true); }}>Remover logo</button>}
                </div>
              </div>
            </div>
            <label>Nome da loja<input name="name" required defaultValue={store.name} key={`${store.id}-${store.name}`} /></label>
            <label>WhatsApp para receber pedidos<input name="whatsapp" required defaultValue={store.whatsapp} key={`${store.id}-${store.whatsapp}`} placeholder="5511999999999" /></label>
            <label>Tempo médio de entrega<input name="delivery_time" required maxLength={60} defaultValue={store.delivery_time ?? "30–45 min"} key={`${store.id}-${store.delivery_time}`} placeholder="Ex.: 30–45 min" /></label>
            <label className="settings-description">Endereço para retirada<textarea name="address" defaultValue={store.address ?? ""} key={`${store.id}-${store.address}`} rows={3} maxLength={300} placeholder="Rua, número, bairro, cidade - UF" /></label>
            <label className="settings-description">Descrição curta<input name="description" defaultValue={store.description ?? ""} key={`${store.id}-${store.description}`} placeholder="Conte em uma frase o que torna sua loja especial" /></label>
            <div className="settings-submit"><span>Link do cardápio: <b>/cardapio/{store.slug}</b></span><button className="button button-dark button-small" type="submit" disabled={savingStore}>{savingStore ? "Salvando..." : "Salvar alterações"} <Check size={15} /></button></div>
          </form>
        </section>}
      </div>
    </main>
    {notice && <div className="toast"><Check size={17} />{notice}</div>}
    {showNew && <div className="modal-backdrop" onClick={() => setShowNew(false)}><section className="checkout-modal product-modal" onClick={(event) => event.stopPropagation()}><div className="drawer-header"><div><span className="eyebrow">{editingProduct ? "Editar cardápio" : "Adicionar ao cardápio"}</span><h2>{editingProduct ? "Editar produto" : "Novo produto"}</h2></div><button className="icon-button" onClick={() => setShowNew(false)} aria-label="Fechar"><X size={21} /></button></div><form className="checkout-form" onSubmit={(event) => void saveProduct(event)}>
      <label>Nome do produto<input required maxLength={100} value={formName} onChange={(event) => setFormName(event.target.value)} placeholder="Ex.: Quentinha baby" /></label>
      <label>Categoria<select value={formCategoryId || categories[0]?.id || ""} onChange={(event) => setFormCategoryId(event.target.value)}><option value="">Sem categoria</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      <label>Descrição<input maxLength={220} value={formDescription} onChange={(event) => setFormDescription(event.target.value)} placeholder="Conte o que vai deixar esse prato irresistível" /></label>
      <label>Preço base (R$)<input required inputMode="decimal" value={formPrice} onChange={(event) => setFormPrice(event.target.value)} placeholder="Ex.: 13,00" /></label>
      <div className="product-image-field"><span className="settings-field-label">Foto do produto</span><span className="upload-hint">JPG, PNG ou WEBP · até 5 MB</span><div className="product-image-picker">{formImagePreview ? <img src={formImagePreview} alt="Prévia do produto" /> : <div className="product-image-empty"><ImageIcon size={22} /><span>Sem foto</span></div>}<div className="product-image-actions"><label className="button button-dark button-small upload-button"><ImageIcon size={15} />{formImageFile ? "Trocar foto" : "Escolher foto"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file) { setFormImageFile(file); setFormImagePreview(URL.createObjectURL(file)); setRemoveProductImage(false); } event.currentTarget.value = ""; }} /></label>{formImagePreview && <button className="remove-image-button" type="button" onClick={() => { setFormImageFile(null); setFormImagePreview(""); setRemoveProductImage(true); }}>Remover foto</button>}</div></div></div>
      <fieldset className="weekdays-field"><legend>Disponível nos dias</legend><div>{weekDays.map((day) => <label key={day.id} className={formWeekdays.includes(day.id) ? "weekday-selected" : ""}><input type="checkbox" checked={formWeekdays.includes(day.id)} onChange={() => setFormWeekdays((current) => current.includes(day.id) ? current.filter((value) => value !== day.id) : [...current, day.id])} /><span>{day.short}</span></label>)}</div><small>O produto aparece no cardápio apenas nos dias selecionados.</small></fieldset>
      {pageError && <p className="form-error">{pageError}</p>}
      <button className="button button-primary button-full" type="submit" disabled={savingProduct}>{savingProduct ? "Salvando..." : editingProduct ? "Salvar alterações" : "Adicionar produto"} <Check size={17} /></button>
    </form></section></div>}
    {editingOptionsProduct && <div className="modal-backdrop" onClick={() => !savingOptions && setEditingOptionsProduct(null)}><section className="checkout-modal options-admin-modal" onClick={(event) => event.stopPropagation()}><div className="drawer-header"><div><span className="eyebrow">Personalização do cliente</span><h2>Opções · {editingOptionsProduct.name}</h2></div><button className="icon-button" onClick={() => setEditingOptionsProduct(null)} aria-label="Fechar"><X size={21} /></button></div><form className="options-admin-form" onSubmit={(event) => void saveProductOptions(event)}><p className="options-admin-intro">Crie grupos como “Arroz” ou “Feijão”. Defina quantas opções o cliente precisa ou pode escolher e quanto cada adicional custa.</p>{optionFormGroups.map((group, groupIndex) => <fieldset className="admin-option-group" key={group.id ?? `new-${groupIndex}`}><div className="admin-option-group-title"><label>Nome do grupo<input required maxLength={60} value={group.name} onChange={(event) => updateOptionGroup(groupIndex, { name: event.target.value })} placeholder="Ex.: Arroz" /></label><button className="icon-button danger-action" type="button" aria-label={`Remover grupo ${group.name || groupIndex + 1}`} onClick={() => setOptionFormGroups((current) => current.filter((_, index) => index !== groupIndex))}><Trash2 size={15} /></button></div><div className="admin-option-limits"><label>Mínimo<select value={group.min_choices} onChange={(event) => updateOptionGroup(groupIndex, { min_choices: Number(event.target.value) })}>{Array.from({ length: Math.max(6, group.max_choices + 1) }, (_, index) => <option value={index} key={index}>{index}{index === 0 ? " (opcional)" : ""}</option>)}</select></label><label>Máximo<select value={group.max_choices} onChange={(event) => updateOptionGroup(groupIndex, { max_choices: Number(event.target.value) })}>{Array.from({ length: 10 }, (_, index) => index + 1).map((count) => <option value={count} key={count}>{count}</option>)}</select></label></div><div className="admin-option-choices"><div className="admin-option-choices-heading"><span>Opções disponíveis</span><small>Preço adicional</small></div>{group.options.map((option, optionIndex) => <div className="admin-option-row" key={option.id ?? `new-${groupIndex}-${optionIndex}`}><input aria-label={`Nome da opção ${optionIndex + 1}`} required maxLength={80} value={option.name} onChange={(event) => updateOptionChoice(groupIndex, optionIndex, { name: event.target.value })} placeholder="Ex.: Arroz branco" /><label className="admin-option-price"><span>R$</span><input aria-label={`Preço adicional para ${option.name || "opção"}`} type="number" min="0" step="0.01" value={option.price_delta} onChange={(event) => updateOptionChoice(groupIndex, optionIndex, { price_delta: Number(event.target.value) })} /></label><button className="icon-button danger-action" type="button" aria-label={`Remover opção ${option.name}`} onClick={() => updateOptionGroup(groupIndex, { options: group.options.filter((_, index) => index !== optionIndex) })}><X size={14} /></button></div>)}<button className="category-add" type="button" onClick={() => updateOptionGroup(groupIndex, { options: [...group.options, { name: "", price_delta: 0, is_available: true, position: group.options.length }] })}><Plus size={14} /> Adicionar opção</button></div></fieldset>)}<button className="category-add add-option-group" type="button" onClick={() => setOptionFormGroups((current) => [...current, { name: "", min_choices: 1, max_choices: 1, position: current.length, options: [{ name: "", price_delta: 0, is_available: true, position: 0 }] }])}><Plus size={14} /> Adicionar grupo de escolhas</button>{pageError && <p className="form-error">{pageError}</p>}<div className="options-admin-footer"><span>O preço base do produto é <b>{money(editingOptionsProduct.price)}</b>.</span><button className="button button-primary" type="submit" disabled={savingOptions}>{savingOptions ? "Salvando..." : "Salvar opções"} <Check size={16} /></button></div></form></section></div>}
    {showNewStore && <div className="modal-backdrop" onClick={() => setShowNewStore(false)}><section className="checkout-modal product-modal" onClick={(event) => event.stopPropagation()}><div className="drawer-header"><div><span className="eyebrow">Painel master</span><h2>Nova loja</h2></div><button className="icon-button" onClick={() => setShowNewStore(false)} aria-label="Fechar"><X size={21} /></button></div><form className="checkout-form" onSubmit={(event) => void createStore(event)}><label>Nome do estabelecimento<input name="name" required maxLength={100} placeholder="Ex.: Quintal & Brasa" /></label><label>Endereço do cardápio<input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Use letras minúsculas, números e hífens" placeholder="quintal-e-brasa" /></label><label>WhatsApp com DDD<input name="whatsapp" required inputMode="tel" placeholder="5511999999999" /></label><label>Descrição<input name="description" maxLength={220} placeholder="Uma frase sobre a loja" /></label>{pageError && <p className="form-error">{pageError}</p>}<button className="button button-primary button-full" type="submit">Criar estabelecimento <Plus size={17} /></button></form></section></div>}
    {showNewCategory && <div className="modal-backdrop" onClick={() => setShowNewCategory(false)}><section className="checkout-modal product-modal" onClick={(event) => event.stopPropagation()}><div className="drawer-header"><div><span className="eyebrow">Organize sua vitrine</span><h2>Nova categoria</h2></div><button className="icon-button" onClick={() => setShowNewCategory(false)} aria-label="Fechar"><X size={21} /></button></div><form className="checkout-form" onSubmit={(event) => void saveCategory(event)}><label>Nome da categoria<input required maxLength={60} value={categoryFormName} onChange={(event) => setCategoryFormName(event.target.value)} placeholder="Ex.: Pratos da casa" /></label>{pageError && <p className="form-error">{pageError}</p>}<button className="button button-primary button-full" type="submit">Adicionar categoria <Plus size={17} /></button></form></section></div>}
  </div>;
}

function LayersIcon() { return <Menu size={19} />; }

function RequireAdmin() {
  return <AdminPage />;
}

export default function App() {
  return <Routes><Route path="/" element={<LandingPage />} /><Route path="/login" element={<LoginPage />} /><Route path="/admin" element={<RequireAdmin />} /><Route path="/cardapio/:slug" element={<Storefront />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>;
}
