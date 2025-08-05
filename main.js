// main.js (versión final con integración PayPal + Modal de confirmación + WhatsApp)

// --- DOM Elements ---
const intro = document.getElementById('intro');
const enterBtn = document.getElementById('enterBtn');
const videoIntro = document.getElementById('intro-video');
const videoBackground = document.getElementById('background-video');
const main = document.getElementById('main');

window.addEventListener('DOMContentLoaded', () => {
  if (sessionStorage.getItem('vieneDeInfo')) {
    sessionStorage.removeItem('vieneDeInfo');
    mostrarContenidoPrincipal();
  } else {
    enterBtn.addEventListener('click', () => {
      intro.style.opacity = '0';
      setTimeout(() => {
        intro.style.display = 'none';
        videoIntro.style.opacity = '1';
        videoIntro.play();
      }, 0);

      setTimeout(() => {
        videoBackground.style.display = 'block';
        videoBackground.style.opacity = '1';
        videoBackground.playbackRate = 0.9;
        videoBackground.play().catch(err => console.warn("No se pudo reproducir el background-video:", err));
      }, 3000);
    });

    videoIntro.addEventListener('ended', () => {
      videoIntro.style.transition = 'opacity 1s ease';
      videoIntro.style.opacity = '0';
      setTimeout(() => {
        videoIntro.style.display = 'none';
        main.classList.add('active');
        document.body.style.overflow = 'auto';
        iniciarApp();
      }, 1000);
    });
  }
});

function mostrarContenidoPrincipal() {
  intro.style.display = 'none';
  videoIntro.style.display = 'none';
  videoBackground.style.display = 'block';
  videoBackground.style.opacity = '1';
  videoBackground.playbackRate = 0.9;
  videoBackground.play().catch(err => console.warn("No se pudo reproducir el background-video:", err));
  main.classList.add('active');
  document.body.style.overflow = 'auto';
  iniciarApp();
}

function iniciarApp() {
  const menuToggle = document.getElementById('menuToggle');
  const barsMenu = document.getElementById('navMenu');
  const cartIcon = document.querySelector('.cart-icon');
  const cartMenu = document.querySelector('.cart');
  const overlay = document.getElementById('overlay');
  const navbarLinks = document.querySelectorAll('.navbar-link');
  const productsCart = document.querySelector('.cart-container');
  const total = document.querySelector('.total');
  const buyBtn = document.querySelector('.btn-buy');
  const deleteBtn = document.querySelector('.btn-delete');
  const cartBubble = document.querySelector('.cart-bubble');
  const closeCartBtn = document.querySelector('.cart-close-btn');
  const closeMenuBtn = document.querySelector('.menu-close-btn');
  const productsContainer = document.querySelector(".products-container");

  let cart = JSON.parse(localStorage.getItem("cart")) || [];

  const toggleMenu = () => {
    barsMenu.classList.toggle("open");
    if (cartMenu.classList.contains("open-cart")) {
      cartMenu.classList.remove("open-cart");
      overlay.classList.remove("show-overlay");
      return;
    }
    overlay.classList.toggle("show-overlay");
  };

  const toggleCart = () => {
    cartMenu.classList.toggle("open-cart");
    if (barsMenu.classList.contains("open")) {
      barsMenu.classList.remove("open");
      overlay.classList.remove("show-overlay");
      return;
    }
    overlay.classList.toggle("show-overlay");
  };

  const closeOnClick = (e) => {
    if (!e.target.classList.contains("navbar-link")) return;
    barsMenu.classList.remove("open");
    overlay.classList.remove("show-overlay");
  };

  const closeOnOverlayClick = () => {
    barsMenu.classList.remove("open");
    cartMenu.classList.remove("open-cart");
    overlay.classList.remove("show-overlay");
  };

  const renderProducts = () => {
    if (!productsContainer || typeof gorras === "undefined") return;
    productsContainer.innerHTML = gorras.map(({ id, name, brand, price, img }) => `
      <div class="product">
        <img src="${img}" alt="product" class="product-img">
        <div class="product-text-container">
          <h3 class="product-name">${name}</h3>
          <h2 class="created-by-product">${brand}</h2>
          <p class="product-price">$${price.toFixed(2)}</p>
        </div>
        <div class="btn-product-container">
          <button class="btn-add" data-id="${id}">Añadir</button>
          <button class="btn-info" data-id="${id}">Info</button>
        </div>
      </div>
    `).join("");
  };

  const saveCart = () => localStorage.setItem("cart", JSON.stringify(cart));

  const renderCart = () => {
    if (!cart.length) {
      productsCart.innerHTML = `<p class="empty-msg">No hay productos en el carrito</p>`;
      return;
    }
    productsCart.innerHTML = cart.map(({ id, name, price, img, quantity }) => `
      <div class="cart-item">
        <img src="${img}" alt="producto" />
        <div class="item-info">
          <h3 class="item-title">${name}</h3>
          <p class="item-bid">Precio</p>
          <span class="item-price">$ ${price}</span>
        </div>
        <div class="item-handler">
          <span class="quantity-handler down" data-id="${id}">-</span>
          <span class="item-quantity">${quantity}</span>
          <span class="quantity-handler up" data-id="${id}">+</span>
        </div>
      </div>
    `).join("");
  };

  const getEffectivePrice = (product) => {
    if (product.id === 1 && product.quantity >= 2 && product.price == 55) {
      return 49.99;
    }
    return product.price;
  };

  const showCartTotal = () => {
    total.innerHTML = `$ ${getCartTotal().toFixed(2)}`;
  };

  const getCartTotal = () => {
    return cart.reduce((acc, cur) => Number(getEffectivePrice(cur)) * cur.quantity + acc, 0);
  };

  const updateCartBubble = () => {
    const totalQuantity = cart.reduce((acc, item) => acc + item.quantity, 0);
    cartBubble.textContent = totalQuantity > 0 ? totalQuantity : "";
  };

  const updateCartState = () => {
    saveCart();
    renderCart();
    showCartTotal();
    renderPayPalButton(cart);
    updateCartBubble();
  };

  const renderPayPalButton = (cart) => {
    if (!window.paypal) return;

    const container = document.getElementById("paypal-button-container");
    if (!container) return;
    container.innerHTML = "";

    if (!cart.length) return;

    const total = cart.reduce((acc, cur) => Number(getEffectivePrice(cur)) * cur.quantity + acc, 0);

    paypal.Buttons({
      createOrder: (data, actions) => {
        return actions.order.create({
          purchase_units: [{ amount: { value: total.toFixed(2) } }]
        });
      },
      onApprove: (data, actions) => {
        return actions.order.capture().then((details) => {
          const nombre = details.payer.name.given_name;
          const carrito = JSON.parse(localStorage.getItem('cart')) || [];
          const resumen = carrito.map(p => `- ${p.quantity} x ${p.name} ($${getEffectivePrice(p)})`).join('\n');
          mostrarModal(nombre, resumen);
        });
      },
      onError: (err) => {
        console.error("❌ Error en PayPal:", err);
        alert("Ocurrió un error al procesar el pago.");
      }
    }).render("#paypal-button-container");
  };

  const mostrarModal = (nombre, resumen) => {
    const modal = document.createElement('div');
    modal.className = 'purchase-modal';
    modal.innerHTML = `
      <div class="modal-content">
        <h2>¡Gracias por tu compra, ${nombre}!</h2>
        <p>Este es el resumen de tu pedido:</p>
        <pre>${resumen}</pre>
        <p>Hacé clic abajo para avisarnos por WhatsApp y coordinar la entrega.</p>
        <a class="whatsapp-btn" href="https://wa.me/5493562437672?text=${encodeURIComponent(`Hola! Soy ${nombre} y ya pagué.\n${resumen}`)}" target="_blank">Contactar por WhatsApp</a>
      </div>
    `;
    document.body.appendChild(modal);
    localStorage.removeItem("cart");
    cart = [];
    updateCartState();
  };

  const handleProductClick = (e) => {
    if (e.target.classList.contains("btn-info")) {
      const id = Number(e.target.dataset.id);
      localStorage.setItem("selectedProductId", id);
      window.location.href = "info.html";
    }
    if (e.target.classList.contains("btn-add")) {
      const id = Number(e.target.dataset.id);
      const product = gorras.find(p => p.id === id);
      if (product) {
        addProduct(product);
      }
    }
  };

  const addProduct = (product) => {
    const existing = cart.find(p => p.id === product.id);
    if (existing) {
      existing.quantity++;
    } else {
      cart.push({ ...product, quantity: 1 });
    }
    updateCartState();
  };

  const handleQuantity = (e) => {
    const id = e.target.dataset.id;
    const product = cart.find(p => p.id.toString() === id);
    if (!product) return;

    if (e.target.classList.contains("down")) {
      if (product.quantity === 1) {
        if (confirm("¿Eliminar producto del carrito?")) {
          cart = cart.filter(p => p.id !== product.id);
        }
      } else {
        product.quantity--;
      }
    } else if (e.target.classList.contains("up")) {
      product.quantity++;
    }
    updateCartState();
  };

  const completeBuy = () => {};
  const deleteCart = () => {
    cart = [];
    updateCartState();
  };

  menuToggle?.addEventListener("click", toggleMenu);
  cartIcon?.addEventListener("click", toggleCart);
  navbarLinks.forEach(link => link.addEventListener("click", closeOnClick));
  overlay?.addEventListener("click", closeOnOverlayClick);
  productsContainer?.addEventListener("click", handleProductClick);
  productsCart?.addEventListener("click", handleQuantity);
  buyBtn?.addEventListener("click", completeBuy);
  deleteBtn?.addEventListener("click", deleteCart);
  closeCartBtn?.addEventListener("click", () => {
    cartMenu.classList.remove("open-cart");
    overlay.classList.remove("show-overlay");
  });
  closeMenuBtn?.addEventListener("click", () => {
    barsMenu.classList.remove("open");
    overlay.classList.remove("show-overlay");
  });

  renderProducts();
  updateCartState();
}

// --- Estilos sugeridos (pegalo en tu CSS) ---
// .purchase-modal {
//   position: fixed;
//   top: 0;
//   left: 0;
//   width: 100vw;
//   height: 100vh;
//   background: rgba(0, 0, 0, 0.8);
//   display: flex;
//   align-items: center;
//   justify-content: center;
//   padding: 1rem;
//   z-index: 9999;
// }
// .modal-content {
//   background: #fff;
//   max-width: 400px;
//   width: 100%;
//   padding: 1.5rem;
//   border-radius: 8px;
//   text-align: center;
//   font-size: 0.95rem;
// }
// .modal-content pre {
//   text-align: left;
//   font-family: monospace;
//   white-space: pre-wrap;
// }
// .whatsapp-btn {
//   display: inline-block;
//   margin-top: 1rem;
//   background: #25d366;
//   color: white;
//   padding: 0.6rem 1rem;
//   border-radius: 5px;
//   text-decoration: none;
//   font-weight: bold;
//   transition: background 0.3s;
// }
// .whatsapp-btn:hover {
//   background: #1ebe5d;
// }
