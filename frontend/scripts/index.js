const API_URL = "http://localhost:1337/api/books?populate=*"

async function fetchUserId(token) {
  const res = await fetch("http://localhost:1337/api/users/me", {
    headers: { Authorization: `Bearer ${token}` }
  })
  if (!res.ok) throw new Error("Kunde inte hämta användare")
  const user = await res.json()
  return user.id
}

async function saveBook(bookId, saveBtn) {
  const token = localStorage.getItem("token")
  const userId = await fetchUserId(token)

  const payload = {
    data: {
      book: { connect: bookId },
      users_permissions_user: { connect: userId }
    }
  }

  try {
    const res = await fetch("http://localhost:1337/api/reading-lists", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    })

    const response = await res.json()

    if (!res.ok) {
      alert("Kunde inte spara boken: " + (response.error?.message || res.statusText))
      return
    }

    saveBtn.textContent = "❤️ Sparad"
    saveBtn.disabled = true
    alert("Boken sparades!")
  } catch (err) {
    console.error("Nätverksfel vid sparning", err)
    alert("Nätverksfel vid sparning")
  }
}

async function rateBook(bookId) {
  const token = localStorage.getItem("token")
  const userId = await fetchUserId(token)

  try {
    const checkRes = await fetch(
      `http://localhost:1337/api/ratings?filters[book][id][$eq]=${bookId}&filters[users_permissions_user][id][$eq]=${userId}`,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    )
    const existing = await checkRes.json()

    if (existing.data && existing.data.length > 0) {
      alert("Du har redan betygsatt denna bok")
      return
    }
  } catch (err) {
    console.error("Fel vid kontroll av betyg", err)
    alert("Något gick fel")
    return
  }

  let score = parseInt(prompt("Sätt betyg (1–10):"), 10)
  if (isNaN(score) || score < 1 || score > 10) {
    alert("Ogiltigt betyg")
    return
  }

  try {
    const res = await fetch("http://localhost:1337/api/ratings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        data: {
          score,
          book: bookId,
          users_permissions_user: userId
        }
      })
    })

    const json = await res.json()

    if (res.ok) {
      alert("Betyg sparat!")
    } else {
      alert("Kunde inte spara betyg: " + (json.error?.message || res.statusText))
    }
  } catch (err) {
    console.error("Fel vid betyg", err)
    alert("Nätverksfel")
  }
}

function handleProtectedAction(cb) {
  const token = localStorage.getItem("token")
  if (!token) return showLoginModal()
  cb()
}

function showLoginModal() {
  document.getElementById("login-modal").classList.remove("hidden")
}

document.addEventListener("DOMContentLoaded", async () => {
  const bookList = document.getElementById("book-list")
  const token = localStorage.getItem("token")

  try {
    const res = await fetch(API_URL)
    const json = await res.json()
    const books = json.data || []

    books.forEach(book => {
      const bookId = book.id
      const title = book.title
      const author = book.author
      const pages = book.pages
      const releaseDate = book.releaseDate
      const cover = book.coverImage

      const imageUrl = cover?.url
        ? `http://localhost:1337${cover.url}`
        : "https://via.placeholder.com/150x200?text=Saknas"

      const card = document.createElement("div")
      card.classList.add("book-card")
      card.innerHTML = `
        <img src="${imageUrl}" alt="${title}" />
        <h2>${title}</h2>
        <p><strong>Författare:</strong> ${author}</p>
        <p><strong>Sidor:</strong> ${pages}</p>
        <p><strong>Utgiven:</strong> ${releaseDate}</p>
        <div class="book-actions">
          <button class="save-btn" data-id="${bookId}">🤍 Spara</button>
          <button class="rate-btn" data-id="${bookId}">⭐ Betygsätt</button>
        </div>
      `

      const saveBtn = card.querySelector(".save-btn")
      saveBtn.addEventListener("click", () => {
        handleProtectedAction(() => saveBook(bookId, saveBtn))
      })

      card.querySelector(".rate-btn").addEventListener("click", () => {
        handleProtectedAction(() => rateBook(bookId))
      })

      bookList.appendChild(card)
    })
  } catch (err) {
    console.error("Kunde inte hämta böcker", err)
    bookList.innerHTML = "<p>Det gick inte att ladda böcker</p>"
  }

  document.getElementById("close-modal")?.addEventListener("click", () => {
    document.getElementById("login-modal").classList.add("hidden")
  })
})
