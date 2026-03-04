import { useEffect, useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import { supabase, Category, Product, Inventory } from './lib/supabase';
import { useAuth } from './contexts/AuthContext';
import { Header } from './components/Header';
import { CategoryFilter } from './components/CategoryFilter';
import { ProductCard } from './components/ProductCard';
import { Cart, CartItem } from './components/Cart';
import { CheckoutTypeModal } from './components/CheckoutTypeModal';
import { LoginModal } from './components/LoginModal';
import { TrackOrderModal } from './components/TrackOrderModal';
import { FloatingButtons } from './components/FloatingButtons';
import { FeaturedProducts } from './components/FeaturedProducts';
import { ProductDetailModal } from './components/ProductDetailModal';
import { Profile } from './pages/Profile';
import { Checkout } from './pages/Checkout';
import { Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

function App() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [inventory, setInventory] = useState<Inventory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutTypeOpen, setIsCheckoutTypeOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isTrackOrderOpen, setIsTrackOrderOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoginFromCheckout, setIsLoginFromCheckout] = useState(false);
  const productsPerPage = 10;

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);

      const [categoriesRes, productsRes, featuredRes, inventoryRes] = await Promise.all([
        supabase.from('categories').select('*').order('name'),
        supabase.from('products').select('*').eq('is_active', true).order('name'),
        supabase.from('products').select('*').eq('is_active', true).eq('is_featured', true).order('created_at', { ascending: false }).limit(10),
        supabase.from('inventory').select('*'),
      ]);

      if (categoriesRes.error) {
        console.error('Categories error:', categoriesRes.error);
      } else if (categoriesRes.data) {
        console.log('Categories loaded:', categoriesRes.data.length);
        setCategories(categoriesRes.data);
      }

      if (productsRes.error) {
        console.error('Products error:', productsRes.error);
      } else if (productsRes.data) {
        console.log('Products loaded:', productsRes.data.length);
        setProducts(productsRes.data);
      }

      if (inventoryRes.error) {
        console.error('Inventory error:', inventoryRes.error);
      } else if (inventoryRes.data) {
        console.log('Inventory loaded:', inventoryRes.data.length);
        setInventory(inventoryRes.data);
      }

      if (featuredRes.error) {
        console.error('Featured error:', featuredRes.error);
      } else if (featuredRes.data && featuredRes.data.length > 0) {
        setFeaturedProducts(featuredRes.data);
      } else if (productsRes.data) {
        setFeaturedProducts(productsRes.data.slice(0, 10));
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }

  const filteredProducts = products
    .filter((p) => selectedCategory ? p.category_id === selectedCategory : true)
    .filter((p) => searchQuery === '' || p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.description.toLowerCase().includes(searchQuery.toLowerCase()));

  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
  const startIndex = (currentPage - 1) * productsPerPage;
  const endIndex = startIndex + productsPerPage;
  const currentProducts = filteredProducts.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);

    const productsListing = document.getElementById('products-listing');
    if (productsListing) {
      productsListing.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCategoryChange = (cat: string | null) => {
    setSelectedCategory(cat);
    setCurrentPage(1);
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  };

  const addToCart = (product: Product, quantity: number = 1) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });
  };

  const updateQuantity = (productId: string, quantity: number) => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const removeItem = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const replaceCart = (items: Array<{ product: Product; quantity: number }>) => {
    setCartItems(items);
  };

  const handleCheckout = () => {
    setIsCartOpen(false);
    if (user) {
      navigate('/checkout');
    } else {
      setIsCheckoutTypeOpen(true);
    }
  };

  const handleGuestCheckout = () => {
    setIsCheckoutTypeOpen(false);
    navigate('/checkout');
  };

  const handleLoginCheckout = () => {
    setIsCheckoutTypeOpen(false);
    setIsLoginFromCheckout(true);
    setIsLoginOpen(true);
  };

  const handleHeaderLogin = () => {
    setIsLoginFromCheckout(false);
    setIsLoginOpen(true);
  };

  const handleLoginSuccess = () => {
    setIsLoginOpen(false);
    if (isLoginFromCheckout) {
      navigate('/checkout');
    }
    setIsLoginFromCheckout(false);
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const totalCartItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-amber-400 animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Cargando productos...</p>
        </div>
      </div>
    );
  }

  const getCategoryName = (categoryId: string) => {
    return categories.find((cat) => cat.id === categoryId)?.name || '';
  };

  const mainListingTitle = selectedCategory
    ? `Productos en ${getCategoryName(selectedCategory)}`
    : 'Todos los productos';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 overflow-x-hidden">
      <Routes>
        <Route
          path="/perfil"
          element={<Profile cartItemsCount={totalCartItems} onReplaceCart={replaceCart} />}
        />
        <Route
          path="/checkout"
          element={<Checkout items={cartItems} onClearCart={handleClearCart} />}
        />
        <Route
          path="/"
          element={
            <>
              <Header
                onSearch={handleSearchChange}
                searchQuery={searchQuery}
                onLoginClick={handleHeaderLogin}
              />

              <main className="container mx-auto px-4 py-6 md:py-10 pb-32 max-w-[1800px] overflow-x-hidden space-y-8 md:space-y-10">
                {/* Hero principal estilo retail */}
                <section className="grid gap-4 md:gap-6 lg:grid-cols-[2fr,1fr] items-stretch">
                  <div className="bg-gradient-to-br from-orange-600 via-amber-500 to-yellow-400 rounded-2xl md:rounded-3xl p-5 sm:p-7 md:p-8 shadow-xl relative overflow-hidden">
                    <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top,_#ffffff_0,_transparent_55%)]" />
                    <div className="relative z-10 flex flex-col h-full justify-between gap-6">
                      <div className="space-y-3 sm:space-y-4">
                        <p className="inline-flex items-center gap-2 bg-black/15 text-white/90 text-xs sm:text-sm font-semibold px-3 py-1 rounded-full backdrop-blur">
                          <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                          Todo para tus proyectos del hogar
                        </p>
                        <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold text-white leading-tight">
                          Encuentra todo para tu hogar en un solo lugar
                        </h1>
                        <p className="text-sm sm:text-base md:text-lg text-white/90 max-w-xl">
                          Ferretería, construcción, jardín, electricidad y mucho más. Productos
                          seleccionados y stock actualizado en tiempo real.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                        <button
                          onClick={() => {
                            const el = document.getElementById('products-listing');
                            if (el) {
                              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }
                          }}
                          className="inline-flex items-center justify-center px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl bg-slate-900 text-white font-semibold text-sm sm:text-base shadow-lg shadow-slate-900/40 hover:bg-slate-800 transition-colors"
                        >
                          Ver todos los productos
                        </button>
                        <button
                          onClick={() => {
                            const el = document.getElementById('featured-section');
                            if (el) {
                              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }
                          }}
                          className="inline-flex items-center justify-center px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl bg-white/15 text-white font-semibold text-sm sm:text-base border border-white/40 hover:bg-white/25 transition-colors"
                        >
                          Ver ofertas destacadas
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3 sm:gap-4">
                    <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-lg">
                      <div>
                        <p className="text-xs font-semibold tracking-[0.15em] uppercase text-amber-400 mb-1">
                          Cuotas sin interés
                        </p>
                        <h2 className="text-base sm:text-lg font-bold text-white mb-1.5">
                          Hasta 10 cuotas sin interés
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-300">
                          Paga tus proyectos en cómodas cuotas usando tu tarjeta de crédito.
                        </p>
                      </div>
                      <p className="mt-3 text-[11px] text-slate-500">
                        Sujeto a condiciones de tu banco emisor.
                      </p>
                    </div>

                    <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-lg">
                      <div>
                        <p className="text-xs font-semibold tracking-[0.15em] uppercase text-emerald-400 mb-1">
                          Envío rápido
                        </p>
                        <h2 className="text-base sm:text-lg font-bold text-white mb-1.5">
                          Envío express desde 2 horas
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-300">
                          Recibe miles de productos en el mismo día, dependiendo de tu comuna.
                        </p>
                      </div>
                      <p className="mt-3 text-[11px] text-slate-500">
                        Consulta cobertura y tiempos al finalizar tu compra.
                      </p>
                    </div>
                  </div>
                </section>

                {/* Sección de categorías y destacados */}
                <section className="grid gap-6 lg:gap-8 lg:grid-cols-[1.1fr,2.2fr]">
                  <div className="space-y-4">
                    {categories.length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-slate-200 mb-2">
                          Explora por categoría
                        </h3>
                        <CategoryFilter
                          categories={categories}
                          selectedCategory={selectedCategory}
                          onSelectCategory={handleCategoryChange}
                        />
                      </div>
                    )}

                    {featuredProducts.length > 0 && !selectedCategory && (
                      <div
                        id="featured-section"
                        className="bg-slate-900/70 border border-amber-500/20 rounded-2xl p-4 sm:p-5"
                      >
                        <h3 className="text-sm font-semibold text-slate-200 mb-3">
                          Los descuentos que estabas buscando
                        </h3>
                        <FeaturedProducts
                          products={featuredProducts}
                          inventory={inventory}
                          onProductClick={setSelectedProduct}
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    {filteredProducts.length === 0 ? (
                      <div className="text-center py-16 bg-slate-900/60 border border-amber-500/20 rounded-2xl">
                        <p className="text-slate-300 text-lg mb-2">No hay productos disponibles</p>
                        <p className="text-slate-500 text-sm">
                          Prueba limpiando el buscador o seleccionando otra categoría.
                        </p>
                      </div>
                    ) : (
                      <section id="products-listing" className="mb-4 sm:mb-6">
                        <div className="flex items-center justify-between gap-3 mb-4 sm:mb-5">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="hidden sm:block flex-1 h-px bg-gradient-to-r from-transparent via-amber-500/30 to-transparent" />
                            <h2 className="text-xl sm:text-2xl font-bold text-white truncate">
                              {mainListingTitle}
                            </h2>
                            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-amber-500/30 to-transparent" />
                          </div>
                          <span className="text-xs sm:text-sm text-slate-400 whitespace-nowrap ml-2">
                            {filteredProducts.length} productos
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-5 mb-6 sm:mb-8">
                          {currentProducts.map((product, index) => (
                            <ProductCard
                              key={product.id}
                              product={product}
                              inventory={inventory.find((inv) => inv.product_id === product.id)}
                              onAddToCart={addToCart}
                              onProductClick={setSelectedProduct}
                              priority={index < 5}
                            />
                          ))}
                        </div>

                        {totalPages > 1 && (
                          <div className="flex flex-col items-center gap-4 sm:gap-6 mt-8">
                            <div className="h-px w-24 bg-gradient-to-r from-transparent via-amber-500/50 to-transparent" />

                            <div className="flex items-center justify-center gap-3 flex-wrap">
                              <button
                                onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                                disabled={currentPage === 1}
                                className="p-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-all border border-amber-500/20 hover:border-amber-500/40 hover:shadow-lg hover:shadow-amber-500/10"
                                title="Página anterior"
                              >
                                <ChevronLeft className="w-5 h-5" />
                              </button>

                              <div className="flex gap-2 flex-wrap justify-center">
                                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                                  let pageNum: number;
                                  if (totalPages <= 7) {
                                    pageNum = i + 1;
                                  } else if (currentPage <= 4) {
                                    pageNum = i + 1;
                                  } else if (currentPage >= totalPages - 3) {
                                    pageNum = totalPages - 6 + i;
                                  } else {
                                    pageNum = currentPage - 3 + i;
                                  }
                                  return (
                                    <button
                                      key={pageNum}
                                      onClick={() => handlePageChange(pageNum)}
                                      className={`px-3.5 py-2 rounded-lg font-semibold transition-all ${
                                        currentPage === pageNum
                                          ? 'bg-orange-600 text-white shadow-lg shadow-orange-500/30 border border-orange-500/50'
                                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-amber-500/20 hover:border-amber-500/40 hover:shadow-lg hover:shadow-amber-500/10'
                                      }`}
                                    >
                                      {pageNum}
                                    </button>
                                  );
                                })}
                              </div>

                              <button
                                onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                                disabled={currentPage === totalPages}
                                className="p-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-all border border-amber-500/20 hover:border-amber-500/40 hover:shadow-lg hover:shadow-amber-500/10"
                                title="Página siguiente"
                              >
                                <ChevronRight className="w-5 h-5" />
                              </button>
                            </div>

                            <div className="text-slate-400 text-sm">
                              Página{' '}
                              <span className="text-amber-400 font-semibold">{currentPage}</span> de{' '}
                              <span className="text-amber-400 font-semibold">{totalPages}</span>
                            </div>

                            <div className="h-px w-24 bg-gradient-to-r from-transparent via-amber-500/50 to-transparent" />
                          </div>
                        )}
                      </section>
                    )}

                    {selectedCategory && featuredProducts.length > 0 && (
                      <div className="mt-6">
                        <h3 className="text-sm font-semibold text-slate-200 mb-3">
                          También te puede interesar
                        </h3>
                        <FeaturedProducts
                          products={featuredProducts}
                          inventory={inventory}
                          onProductClick={setSelectedProduct}
                        />
                      </div>
                    )}
                  </div>
                </section>
              </main>

              <FloatingButtons
                cartItemsCount={totalCartItems}
                onCartClick={() => setIsCartOpen(true)}
                onTrackClick={() => setIsTrackOrderOpen(true)}
              />

              <Cart
                isOpen={isCartOpen}
                onClose={() => setIsCartOpen(false)}
                items={cartItems}
                onUpdateQuantity={updateQuantity}
                onRemoveItem={removeItem}
                onCheckout={handleCheckout}
              />

              <CheckoutTypeModal
                isOpen={isCheckoutTypeOpen}
                onClose={() => setIsCheckoutTypeOpen(false)}
                onGuestCheckout={handleGuestCheckout}
                onLoginCheckout={handleLoginCheckout}
              />

              <LoginModal
                isOpen={isLoginOpen}
                onClose={() => setIsLoginOpen(false)}
                onLoginSuccess={handleLoginSuccess}
              />

              <TrackOrderModal
                isOpen={isTrackOrderOpen}
                onClose={() => setIsTrackOrderOpen(false)}
              />

              <ProductDetailModal
                product={selectedProduct}
                inventory={inventory.find((inv) => inv.product_id === selectedProduct?.id)}
                onClose={() => setSelectedProduct(null)}
                onAddToCart={addToCart}
              />
            </>
          }
        />
      </Routes>
    </div>
  );
}

export default App;
