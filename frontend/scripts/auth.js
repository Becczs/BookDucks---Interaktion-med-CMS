document.addEventListener("DOMContentLoaded", async () => {
  const nav = document.getElementById("nav-links")
  const token = localStorage.getItem("token")
  const username = localStorage.getItem("username")

  if (!nav) return

  const inPagesFolder = location.pathname.includes("/pages/")
  const path = inPagesFolder ? "../" : ""

  if (token && username) {
    nav.innerHTML = `
      <a href="${path}index.html">Hem</a>
      <a href="${path}pages/profile.html">Profil</a>
      <div class="username-wrapper">
      <i class="fas fa-user"></i>
      <span class="username">${username}</span>
    </div>

      <a href="#" id="logout-link">Logga ut</a>
    `

    const logoutLink = document.getElementById("logout-link")
    logoutLink.addEventListener("click", e => {
      e.preventDefault()
      localStorage.removeItem("token")
      localStorage.removeItem("username")
      localStorage.removeItem("userId")
      window.location.href = path + "index.html"
    })
  } else {
    nav.innerHTML = `
      <a href="${path}index.html">Hem</a>
      <a href="${path}pages/login.html">Logga in</a>
    `
  }

  const loginForm = document.getElementById("auth-form")
  if (loginForm) {
    const usernameInput = document.getElementById("username")
    const emailInput = document.getElementById("email")
    const passwordInput = document.getElementById("password")
    const formTitle = document.getElementById("form-title")
    const submitBtn = document.getElementById("submit-btn")
    const toggleText = document.getElementById("toggle-text")

    let isLogin = true

    function toggleForm() {
      isLogin = !isLogin

      if (isLogin) {
        formTitle.textContent = "Logga in"
        submitBtn.textContent = "Logga in"
        usernameInput.classList.add("hidden")
        toggleText.innerHTML = `Har du inget konto? <a href="#" id="toggle-link">Registrera dig här</a>`
      } else {
        formTitle.textContent = "Registrera"
        submitBtn.textContent = "Registrera"
        usernameInput.classList.remove("hidden")
        toggleText.innerHTML = `Har du redan ett konto? <a href="#" id="toggle-link">Logga in här</a>`
      }

      const newToggle = document.getElementById("toggle-link")
      newToggle.addEventListener("click", e => {
        e.preventDefault()
        toggleForm()
      })
    }

    const firstToggle = document.getElementById("toggle-link")
    firstToggle.addEventListener("click", e => {
      e.preventDefault()
      toggleForm()
    })

    loginForm.addEventListener("submit", async e => {
      e.preventDefault()

      const email = emailInput.value
      const password = passwordInput.value
      const username = usernameInput.value

      let endpoint = ""
      let body = {}

      if (isLogin) {
        endpoint = "http://localhost:1337/api/auth/local"
        body = {
          identifier: email,
          password: password
        }
      } else {
        endpoint = "http://localhost:1337/api/auth/local/register"
        body = {
          username: username,
          email: email,
          password: password
        }
      }

      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(body)
        })

        const data = await res.json()

        if (res.ok) {
          localStorage.setItem("token", data.jwt)
          localStorage.setItem("username", data.user.username)
          localStorage.setItem("userId", data.user.id)
          window.location.href = "../index.html"
        } else {
          alert(data.error?.message || "Något gick fel")
        }
      } catch (err) {
        console.error("Autentiseringsfel", err)
        alert("kunde inte kontakta servern")
      }
    })
  }
})
