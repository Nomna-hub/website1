document.addEventListener("DOMContentLoaded", function () {

    // FILTER DROPDOWNS
    const filterBoxes = document.querySelectorAll(".filter-box");

    filterBoxes.forEach(function (box) {
        const button = box.querySelector(".filter-btn");
        const menu = box.querySelector(".filter-menu");

        if (!button || !menu) return;

        button.addEventListener("click", function (e) {
            e.stopPropagation();

            document.querySelectorAll(".filter-menu.show").forEach(function (item) {
                if (item !== menu) item.classList.remove("show");
            });

            menu.classList.toggle("show");
        });

        menu.addEventListener("click", function (e) {
            e.stopPropagation();
        });
    });

    document.addEventListener("click", function () {
        document.querySelectorAll(".filter-menu.show").forEach(function (menu) {
            menu.classList.remove("show");
        });
    });

    // PRODUCT FILTERING
    const productContainer = document.querySelector(".grid--products");
    const products = productContainer
        ? Array.from(productContainer.querySelectorAll(".product-card"))
        : [];

    const sortSelect = document.querySelector("#sortProducts");
    const clearButton = document.querySelector("#clearFilters");

    const priceMin = document.querySelector("#priceMin");
    const priceMax = document.querySelector("#priceMax");

    const originalOrder = [...products];

    function getPrice(product) {
        const priceEl = product.querySelector(".product-card__price");
        return priceEl
            ? Number(priceEl.textContent.replace(/[^0-9.]/g, "")) || 0
            : 0;
    }

    function getSelectedFilters() {
        const filters = {};

        document.querySelectorAll(".filter-box").forEach(function (box) {
            const filterKey = (box.dataset.filter || "").toLowerCase().trim();
            if (!filterKey) return;

            const selected = Array.from(
                box.querySelectorAll('input[type="checkbox"]:checked')
            ).map(function (input) {
                return input.value.toLowerCase().trim();
            });

            filters[filterKey] = selected;
        });

        return filters;
    }

    function filterProducts() {
        if (!productContainer) return;

        const filters = getSelectedFilters();

        const min = priceMin && priceMin.value !== ""
            ? Number(priceMin.value)
            : 0;

        const max = priceMax && priceMax.value !== ""
            ? Number(priceMax.value)
            : Infinity;

        products.forEach(function (product) {
            const category = (product.dataset.category || "").toLowerCase().trim();
            const colour = (product.dataset.colour || "").toLowerCase().trim();
            const sizes = (product.dataset.size || "")
                .toLowerCase()
                .split(",")
                .map(function (s) {
                    return s.trim();
                });

            const categoryMatch = !filters.category?.length ||
                filters.category.includes(category);

            const colourMatch = !filters.colour?.length ||
                filters.colour.includes(colour);

            const sizeMatch = !filters.size?.length ||
                filters.size.some(function (selectedSize) {
                    return sizes.includes(selectedSize);
                });

            const price = getPrice(product);
            const priceMatch = price >= min && price <= max;

            product.style.display =
                categoryMatch && colourMatch && sizeMatch && priceMatch
                    ? ""
                    : "none";
        });
    }

    document.querySelectorAll('.filter-menu input[type="checkbox"]').forEach(
        function (checkbox) {
            checkbox.addEventListener("change", filterProducts);
        }
    );

    if (priceMin) priceMin.addEventListener("input", filterProducts);
    if (priceMax) priceMax.addEventListener("input", filterProducts);

    // SORT PRODUCTS
    if (sortSelect && productContainer) {
        sortSelect.addEventListener("change", function () {
            let sortedProducts = [...products];

            if (sortSelect.value === "low-to-high") {
                sortedProducts.sort(function (a, b) {
                    return getPrice(a) - getPrice(b);
                });
            } else if (sortSelect.value === "high-to-low") {
                sortedProducts.sort(function (a, b) {
                    return getPrice(b) - getPrice(a);
                });
            } else if (sortSelect.value === "newest") {
                sortedProducts.reverse();
            } else {
                sortedProducts = [...originalOrder];
            }

            sortedProducts.forEach(function (product) {
                productContainer.appendChild(product);
            });

            filterProducts();
        });
    }

    // CLEAR FILTERS
    if (clearButton) {
        clearButton.addEventListener("click", function () {
            document.querySelectorAll('.filter-menu input[type="checkbox"]').forEach(
                function (checkbox) {
                    checkbox.checked = false;
                }
            );

            if (priceMin) priceMin.value = "";
            if (priceMax) priceMax.value = "";
            if (sortSelect) sortSelect.value = "featured";

            originalOrder.forEach(function (product) {
                productContainer.appendChild(product);
            });

            filterProducts();
        });
    }

    // ADD TO CART & CART DRAWER
    const cartIcon = document.querySelector(".header-icons .bi-bag");
    const cartItems = [];
    let badge = document.querySelector(".cart-count");

    if (cartIcon && !badge) {
        badge = document.createElement("span");
        badge.className = "cart-count";
        cartIcon.parentElement.appendChild(badge);
    }

    const searchIcon = document.querySelector(".header-icons .bi-search");
    const accountIcon = document.querySelector(".header-icons .bi-person");

    const catalogData = [
        { title: "Cotton Knit Poncho", price: 24, img: "images/img5.jpg", url: "Products.html" },
        { title: "Leather Biker Jacket", price: 18, img: "images/img6.jpg", url: "Products.html" },
        { title: "Suede Bomber Jacket", price: 22, img: "images/img7.jpg", url: "Products.html" },
        { title: "Graphic Cotton Tee", price: 26, img: "images/img8.jpg", url: "Products.html" },
        { title: "Tailored Three-Piece Suit", price: 32, img: "images/img9.jpg", url: "Products.html" },
        { title: "Canvas Tote Bag", price: 28, img: "images/img4.png", url: "Products.html" },
        { title: "Everyday Backpack", price: 21, img: "images/img10.jpg", url: "Products.html" },
        { title: "Leather Wallet", price: 16, img: "images/img11.jpg", url: "Products.html" },
        { title: "Classic Casual Shirt", price: 30, img: "images/img18.jpg", url: "Products.html" },
        { title: "Elegant Summer Dress", price: 35, img: "images/img17.jpg", url: "Products.html" },
        { title: "Casual Fashion Shoes", price: 27, img: "images/img16.jpg", url: "Products.html" },
        { title: "Premium Fashion Jacket", price: 40, img: "images/img15.jpg", url: "Products.html" }
    ];

    let overlay = document.querySelector(".site-overlay");
    if (!overlay) {
        overlay = document.createElement("div");
        overlay.className = "site-overlay";
        document.body.appendChild(overlay);
    }

    let searchModal = document.querySelector("#headerSearchModal");
    if (!searchModal) {
        searchModal = document.createElement("div");
        searchModal.id = "headerSearchModal";
        searchModal.className = "search-modal";
        searchModal.setAttribute("role", "dialog");
        searchModal.setAttribute("aria-label", "Search products");
        searchModal.innerHTML = `
            <div class="search-modal__inner">
                <div class="search-modal__bar">
                    <i class="bi bi-search" aria-hidden="true"></i>
                    <input type="search" id="headerSearchInput" placeholder="Search jackets, bags, shirts, dresses..." autocomplete="off">
                    <button type="button" class="icon-close-btn" id="closeSearchModal" aria-label="Close search">&times;</button>
                </div>
                <div class="search-results" id="headerSearchResults"></div>
            </div>
        `;
        document.body.appendChild(searchModal);
    }

    let accountModal = document.querySelector("#headerAccountModal");
    if (!accountModal) {
        accountModal = document.createElement("div");
        accountModal.id = "headerAccountModal";
        accountModal.className = "account-modal";
        accountModal.setAttribute("role", "dialog");
        accountModal.setAttribute("aria-label", "Account sign in");
        accountModal.innerHTML = `
            <div class="account-modal__header">
                <h2>Account</h2>
                <button type="button" class="icon-close-btn" id="closeAccountModal" aria-label="Close account modal">&times;</button>
            </div>
            <p>Sign in to view your Fashe orders and saved items.</p>
            <form class="account-form" id="headerAccountForm">
                <div class="form-group">
                    <label for="accEmail">Email</label>
                    <input type="email" id="accEmail" placeholder="you@example.com" required>
                </div>
                <div class="form-group">
                    <label for="accPassword">Password</label>
                    <input type="password" id="accPassword" placeholder="••••••••" required>
                </div>
                <button type="submit" class="product-card__button">Sign In</button>
                <p class="account-status" id="headerAccountStatus"></p>
            </form>
        `;
        document.body.appendChild(accountModal);
    }

    let cartDrawer = document.querySelector("#headerCartDrawer");
    if (!cartDrawer) {
        cartDrawer = document.createElement("aside");
        cartDrawer.id = "headerCartDrawer";
        cartDrawer.className = "cart-drawer";
        cartDrawer.setAttribute("aria-label", "Shopping bag");
        cartDrawer.innerHTML = `
            <div class="cart-drawer__header">
                <h2>Your Bag (<span id="drawerBagCount">0</span>)</h2>
                <button type="button" class="icon-close-btn" id="closeCartDrawer" aria-label="Close bag">&times;</button>
            </div>
            <div class="cart-drawer__items" id="cartDrawerItems"></div>
            <div class="cart-drawer__footer">
                <div class="cart-drawer__subtotal">
                    <span>Subtotal</span>
                    <span id="cartSubtotal">$0.00</span>
                </div>
                <button type="button" class="product-card__button" id="checkoutDemoBtn">Checkout</button>
            </div>
        `;
        document.body.appendChild(cartDrawer);
    }

    function closeAllPanels() {
        searchModal.classList.remove("is-open");
        accountModal.classList.remove("is-open");
        cartDrawer.classList.remove("is-open");
        overlay.classList.remove("is-open");
    }

    function openPanel(panel) {
        const isAlreadyOpen = panel.classList.contains("is-open");
        closeAllPanels();
        if (!isAlreadyOpen) {
            panel.classList.add("is-open");
            overlay.classList.add("is-open");
        }
    }

    overlay.addEventListener("click", closeAllPanels);
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") closeAllPanels();
    });

    const searchInput = document.querySelector("#headerSearchInput");
    const searchResults = document.querySelector("#headerSearchResults");

    function renderSearchResults(query) {
        if (!searchResults) return;
        const cleanQuery = query.toLowerCase().trim();
        const matches = cleanQuery
            ? catalogData.filter(function (item) {
                return item.title.toLowerCase().includes(cleanQuery);
            })
            : catalogData.slice(0, 4);

        if (!matches.length) {
            searchResults.innerHTML = `<p class="cart-empty">No products found for "${query}".</p>`;
            return;
        }

        searchResults.innerHTML = matches.map(function (item) {
            return `
                <a href="${item.url}" class="search-result-item">
                    <img src="${item.img}" alt="${item.title}">
                    <div>
                        <h4>${item.title}</h4>
                        <span>$${item.price.toFixed(2)}</span>
                    </div>
                </a>
            `;
        }).join("");
    }

    if (searchIcon) {
        searchIcon.addEventListener("click", function (e) {
            e.stopPropagation();
            openPanel(searchModal);
            renderSearchResults(searchInput ? searchInput.value : "");
            if (searchInput) setTimeout(function () { searchInput.focus(); }, 50);
        });
    }

    if (searchInput) {
        searchInput.addEventListener("input", function () {
            renderSearchResults(searchInput.value);
        });
    }

    document.querySelector("#closeSearchModal")?.addEventListener("click", closeAllPanels);

    if (accountIcon) {
        accountIcon.addEventListener("click", function (e) {
            e.stopPropagation();
            openPanel(accountModal);
        });
    }

    document.querySelector("#closeAccountModal")?.addEventListener("click", closeAllPanels);

    const headerAccountForm = document.querySelector("#headerAccountForm");
    const headerAccountStatus = document.querySelector("#headerAccountStatus");
    if (headerAccountForm && headerAccountStatus) {
        headerAccountForm.addEventListener("submit", function (e) {
            e.preventDefault();
            window.location.href = "login.php";
        });
    }

    const cartDrawerItems = document.querySelector("#cartDrawerItems");
    const cartSubtotalEl = document.querySelector("#cartSubtotal");
    const drawerBagCountEl = document.querySelector("#drawerBagCount");

    function updateCartDrawer() {
        const totalQty = cartItems.reduce(function (sum, item) {
            return sum + item.qty;
        }, 0);
        const subtotal = cartItems.reduce(function (sum, item) {
            return sum + item.price * item.qty;
        }, 0);

        if (badge) badge.textContent = totalQty;
        if (drawerBagCountEl) drawerBagCountEl.textContent = totalQty;
        if (cartSubtotalEl) cartSubtotalEl.textContent = "$" + subtotal.toFixed(2);

        if (!cartDrawerItems) return;

        if (!cartItems.length) {
            cartDrawerItems.innerHTML = `<p class="cart-empty">Your shopping bag is empty.</p>`;
            return;
        }

        cartDrawerItems.innerHTML = cartItems.map(function (item, idx) {
            return `
                <div class="cart-item">
                    <img src="${item.img}" alt="${item.title}">
                    <div>
                        <div class="cart-item__title">${item.title}</div>
                        <div class="cart-item__price">$${(item.price * item.qty).toFixed(2)}</div>
                        <div class="cart-item__qty">
                            <button type="button" class="cart-dec" data-index="${idx}" aria-label="Decrease quantity">-</button>
                            <span>${item.qty}</span>
                            <button type="button" class="cart-inc" data-index="${idx}" aria-label="Increase quantity">+</button>
                        </div>
                    </div>
                    <button type="button" class="cart-item__remove" data-index="${idx}" aria-label="Remove item">&times;</button>
                </div>
            `;
        }).join("");

        cartDrawerItems.querySelectorAll(".cart-inc").forEach(function (btn) {
            btn.addEventListener("click", function () {
                const i = Number(btn.dataset.index);
                const item = cartItems[i];
                item.qty++;
                syncCartAction("update", item.title, item.qty).then(updateCartDrawer);
            });
        });

        cartDrawerItems.querySelectorAll(".cart-dec").forEach(function (btn) {
            btn.addEventListener("click", function () {
                const i = Number(btn.dataset.index);
                const item = cartItems[i];
                if (item.qty > 1) {
                    item.qty--;
                    syncCartAction("update", item.title, item.qty).then(updateCartDrawer);
                } else {
                    syncCartAction("remove", item.title).then(updateCartDrawer);
                }
            });
        });

        cartDrawerItems.querySelectorAll(".cart-item__remove").forEach(function (btn) {
            btn.addEventListener("click", function () {
                const i = Number(btn.dataset.index);
                syncCartAction("remove", cartItems[i].title).then(updateCartDrawer);
            });
        });
    }

    async function syncCartAction(action, title, quantity) {
        const form = new FormData();
        form.append("action", action);
        form.append("product", title);
        if (quantity !== undefined) form.append("quantity", String(quantity));
        await fetch("api.php", { method: "POST", body: form });
        await loadServerCart();
    }

    async function loadServerCart() {
        try {
            const response = await fetch("api.php?action=cart", { headers: { "Accept": "application/json" } });
            if (!response.ok) return;
            const data = await response.json();
            cartItems.splice(0, cartItems.length);
            (data.items || []).forEach(function (item) {
                cartItems.push({
                    title: item.title,
                    price: Number(item.price),
                    img: item.img,
                    qty: Number(item.qty)
                });
            });
            updateCartDrawer();
        } catch (error) {
            console.error("Could not load cart", error);
        }
    }

    document.querySelectorAll(".product-card .product-card__button, .detail-add-btn").forEach(function (button) {
        button.addEventListener("click", function (e) {
            e.preventDefault();
            const card = button.closest(".product-card");
            const detailSection = button.closest(".product-detail__info");

            let title = "Fashe Item";
            let price = 20;
            let img = "images/img5.jpg";
            let qtyToAdd = 1;

            if (card) {
                title = card.querySelector("h3")?.textContent.trim() || title;
                const priceNum = Number((card.querySelector(".product-card__price")?.textContent || "20").replace(/[^0-9.]/g, ""));
                price = priceNum || price;
                img = card.querySelector("img")?.getAttribute("src") || img;
            } else if (detailSection) {
                title = detailSection.querySelector(".product-detail__title")?.textContent.trim() || title;
                const priceNum = Number((detailSection.querySelector(".product-detail__price")?.textContent || "24").replace(/[^0-9.]/g, ""));
                price = priceNum || price;
                img = document.querySelector("#mainProductImage")?.getAttribute("src") || img;
                qtyToAdd = Math.max(1, Number(document.querySelector("#productQty")?.value) || 1);
            }

            syncCartAction("add", title, qtyToAdd).then(function () {
                const originalText = button.textContent;
                button.textContent = "Added!";
                setTimeout(function () {
                    button.textContent = originalText;
                }, 1000);
            });
        });
    });

    if (cartIcon) {
        cartIcon.addEventListener("click", function (e) {
            e.stopPropagation();
            openPanel(cartDrawer);
        });
    }

    document.querySelector("#closeCartDrawer")?.addEventListener("click", closeAllPanels);

    document.querySelector("#checkoutDemoBtn")?.addEventListener("click", function () {
        if (!cartItems.length) return;
        window.location.href = "checkout.php";
    });

    loadServerCart();

    // PRODUCT DETAIL PAGE INTERACTIONS
    const mainProductImage = document.querySelector("#mainProductImage");
    const thumbs = document.querySelectorAll(".product-detail__thumbs .thumb");

    if (mainProductImage && thumbs.length) {
        thumbs.forEach(function (thumb) {
            thumb.addEventListener("click", function () {
                thumbs.forEach(function (t) {
                    t.classList.remove("active");
                });
                thumb.classList.add("active");
                mainProductImage.src = thumb.src;
            });
        });
    }

    document.querySelectorAll(".size-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
            document.querySelectorAll(".size-btn").forEach(function (b) {
                b.classList.remove("active");
            });
            btn.classList.add("active");
        });
    });

    const qtyMinus = document.querySelector("#qtyMinus");
    const qtyPlus = document.querySelector("#qtyPlus");
    const productQty = document.querySelector("#productQty");

    if (qtyMinus && qtyPlus && productQty) {
        qtyMinus.addEventListener("click", function () {
            const current = Number(productQty.value) || 1;
            if (current > 1) productQty.value = current - 1;
        });

        qtyPlus.addEventListener("click", function () {
            const current = Number(productQty.value) || 1;
            if (current < 20) productQty.value = current + 1;
        });
    }

    // CONTACT FORM SUBMIT
    const contactForm = document.querySelector("#contactForm");
    const contactStatus = document.querySelector("#contactStatus");

    if (contactForm && contactStatus) {
        contactForm.addEventListener("submit", function (e) {
            e.preventDefault();
            const form = new FormData(contactForm);
            form.append("action", "contact");
            contactStatus.textContent = "Sending...";
            fetch("api.php", { method: "POST", body: form })
                .then(function (response) { return response.json().then(function (data) { return { ok: response.ok, data: data }; }); })
                .then(function (result) {
                    contactStatus.textContent = result.data.message || result.data.error || "Unable to send message.";
                    if (result.ok) contactForm.reset();
                })
                .catch(function () {
                    contactStatus.textContent = "Unable to send message. Please try again.";
                });
        });
    }

    document.querySelectorAll(".site-footer__form").forEach(function (newsletterForm) {
        newsletterForm.addEventListener("submit", function (e) {
            e.preventDefault();
            const form = new FormData(newsletterForm);
            form.append("action", "newsletter");
            fetch("api.php", { method: "POST", body: form })
                .then(function (response) { return response.json().then(function (data) { return { ok: response.ok, data: data }; }); })
                .then(function (result) {
                    const status = document.createElement("p");
                    status.textContent = result.data.message || result.data.error || "Unable to subscribe.";
                    status.className = "contact-status";
                    newsletterForm.insertAdjacentElement("afterend", status);
                    if (result.ok) newsletterForm.reset();
                })
                .catch(function () {
                    newsletterForm.insertAdjacentHTML("afterend", '<p class="contact-status">Unable to subscribe.</p>');
                });
        });
    });

    // 3-LINE MOBILE HAMBURGER MENU & SUBMENU DROPDOWNS
    const mobileMenuToggle = document.querySelector("#mobileMenuToggle");
    const primaryNav = document.querySelector("#primary-navigation");
    const mobileNavClose = document.querySelector("#mobileNavClose");
    const mobileNavBackdrop = document.querySelector("#mobileNavBackdrop");

    function openMobileMenu() {
        if (!primaryNav) return;
        primaryNav.classList.add("is-open");
        if (mobileMenuToggle) {
            mobileMenuToggle.classList.add("is-active");
            mobileMenuToggle.setAttribute("aria-expanded", "true");
        }
        if (mobileNavBackdrop) mobileNavBackdrop.classList.add("is-open");
        document.body.style.overflow = "hidden";
    }

    function closeMobileMenu() {
        if (!primaryNav) return;
        primaryNav.classList.remove("is-open");
        if (mobileMenuToggle) {
            mobileMenuToggle.classList.remove("is-active");
            mobileMenuToggle.setAttribute("aria-expanded", "false");
        }
        if (mobileNavBackdrop) mobileNavBackdrop.classList.remove("is-open");
        document.body.style.overflow = "";
    }

    if (mobileMenuToggle && primaryNav) {
        mobileMenuToggle.addEventListener("click", function (e) {
            e.preventDefault();
            e.stopPropagation();
            if (primaryNav.classList.contains("is-open")) {
                closeMobileMenu();
            } else {
                openMobileMenu();
            }
        });
    }

    if (mobileNavClose) {
        mobileNavClose.addEventListener("click", function (e) {
            e.preventDefault();
            e.stopPropagation();
            closeMobileMenu();
        });
    }

    if (mobileNavBackdrop) {
        mobileNavBackdrop.addEventListener("click", closeMobileMenu);
    }

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") closeMobileMenu();
    });

    // Submenu toggle on mobile for parent dropdown links
    document.querySelectorAll("#primary-navigation .has-dropdown > a").forEach(function (link) {
        link.addEventListener("click", function (e) {
            if (window.innerWidth <= 860) {
                const parentLi = link.parentElement;
                if (!parentLi.classList.contains("submenu-open")) {
                    e.preventDefault();
                    e.stopPropagation();
                    document.querySelectorAll("#primary-navigation .has-dropdown.submenu-open").forEach(function (openItem) {
                        if (openItem !== parentLi) openItem.classList.remove("submenu-open");
                    });
                    parentLi.classList.add("submenu-open");
                }
            }
        });
    });

    // Direct navigation for all normal nav links & dropdown items on mobile
    document.querySelectorAll("#primary-navigation a").forEach(function (link) {
        link.addEventListener("click", function (e) {
            const href = link.getAttribute("href");
            if (!href || href === "#") return;

            const isDropdownParent = window.innerWidth <= 860 && link.parentElement.classList.contains("has-dropdown");
            if (!isDropdownParent) {
                e.preventDefault();
                closeMobileMenu();
                window.location.assign(href);
            }
        });
    });

    window.addEventListener("resize", function () {
        if (window.innerWidth > 860) {
            closeMobileMenu();
        }
    });

});