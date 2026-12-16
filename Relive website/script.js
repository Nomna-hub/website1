// 1. MOBILE MENU
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
        navLinks.classList.toggle("open");
        const icon = menuToggle.querySelector("i");
        if (navLinks.classList.contains("open")) {
            icon.classList.replace("bi-list", "bi-x-lg");
        } else {
            icon.classList.replace("bi-x-lg", "bi-list");
        }
    });

    document.querySelectorAll(".nav-links a").forEach(link => {
        link.addEventListener("click", () => {
            navLinks.classList.remove("open");
            menuToggle.querySelector("i").className = "bi bi-list";
        });
    });
}

// 2. BACK TO TOP
const backToTop = document.getElementById("backToTop");
if (backToTop) {
    window.addEventListener("scroll", () => {
        if (window.scrollY > 300) {
            backToTop.classList.add("show");
        } else {
            backToTop.classList.remove("show");
        }
    });

    backToTop.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });
}

// 3. SCROLL REVEAL ANIMATION
const revealElements = document.querySelectorAll(".reveal");
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            revealObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.12 });

revealElements.forEach(element => revealObserver.observe(element));

// 4. STATS COUNTER ANIMATION
const counters = document.querySelectorAll("[data-count]");
const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const counter = entry.target;
            const target = Number(counter.dataset.count);
            const duration = 1500;
            const startTime = performance.now();

            function updateCounter(currentTime) {
                const progress = Math.min((currentTime - startTime) / duration, 1);
                const currentValue = Math.floor(target * progress);
                counter.textContent = currentValue >= 1000
                    ? Math.floor(currentValue / 1000) + "k+"
                    : currentValue + "+";

                if (progress < 1) {
                    requestAnimationFrame(updateCounter);
                }
            }

            requestAnimationFrame(updateCounter);
            counterObserver.unobserve(counter);
        }
    });
}, { threshold: 0.5 });

counters.forEach(counter => counterObserver.observe(counter));

// 5. TESTIMONIAL SLIDER
const testimonials = [
    {
        quote: "Relive Academy gave me the confidence to pursue my career in healthcare. The practical modules and video sessions were easy to follow and incredibly helpful.",
        name: "Ayesha Rahman",
        role: "Nursing Student"
    },
    {
        quote: "The clinical training programs are structured like real hospital workflows. I completed my certification at my own pace while working full-time.",
        name: "Dr. Kamran Siddiqui",
        role: "Emergency Care Resident"
    },
    {
        quote: "Having direct mentorship and interactive group sessions made complex diagnostic concepts simple to understand and apply.",
        name: "Sara Malik",
        role: "Medical Lab Technologist"
    }
];

const dots = document.querySelectorAll(".testimonial-dots .dot");
const quoteEl = document.getElementById("testimonialQuote");
const nameEl = document.getElementById("testimonialName");
const roleEl = document.getElementById("testimonialRole");

dots.forEach(dot => {
    dot.addEventListener("click", () => {
        const index = Number(dot.dataset.index);
        dots.forEach(d => d.classList.remove("active"));
        dot.classList.add("active");

        if (quoteEl && nameEl && roleEl) {
            quoteEl.textContent = testimonials[index].quote;
            nameEl.textContent = testimonials[index].name;
            roleEl.textContent = testimonials[index].role;
        }
    });
});

// 6. COURSE CATEGORY FILTER & ACTIVE CARD
const courseCards = document.querySelectorAll(".category-card");
courseCards.forEach(card => {
    card.addEventListener("click", () => {
        courseCards.forEach(item => item.classList.remove("active"));
        card.classList.add("active");
    });
});

const searchInput = document.getElementById("courseSearchInput");
const categorySelect = document.getElementById("courseCategorySelect");

function filterCourses() {
    const query = searchInput ? searchInput.value.toLowerCase() : "";
    const category = categorySelect ? categorySelect.value.toLowerCase() : "all";

    courseCards.forEach(card => {
        const title = card.querySelector("h3").textContent.toLowerCase();
        const matchesQuery = title.includes(query);
        const matchesCategory = category === "all" || title.includes(category);
        card.style.display = (matchesQuery && matchesCategory) ? "block" : "none";
    });
}

searchInput?.addEventListener("input", filterCourses);
categorySelect?.addEventListener("change", filterCourses);
document.querySelector(".category-search")?.addEventListener("submit", e => e.preventDefault());

// 7. MESSAGE & NEWSLETTER FEEDBACK
document.getElementById("messageBtn")?.addEventListener("click", () => {
    alert("Welcome to Relive! Alex Albert will respond to your message shortly.");
});

document.getElementById("newsletterForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    alert("Thank you for subscribing to the Relive newsletter!");
    e.target.reset();
});