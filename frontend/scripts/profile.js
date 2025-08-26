async function fetchUserId(token) {
  const res = await fetch("http://localhost:1337/api/users/me", {
    headers: { Authorization: `Bearer ${token}` }
  })
  if (!res.ok) throw new Error("kunde inte hämta användare")
  const json = await res.json()
  return json.id || json.data?.id
}

async function loadReadingList(userId, token) {
  const container = document.getElementById("readlist-books")
  const sortKey = document.getElementById("sort-readlist").value

  const removedEntries = JSON.parse(localStorage.getItem("removedEntries") || "[]")

  try {
    const url = "http://localhost:1337/api/reading-lists?filters[users_permissions_user][id][$eq]=" + userId + "&populate=book.coverImage"
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (!res.ok) throw new Error("kunde inte hämta läslista")
    const json = await res.json()

    const entries = (json.data || []).filter(entry => !removedEntries.includes(entry.id))

    const books = entries.map(entry => {
      const book = entry.book
      if (!book) return null
      return {
        entryId: entry.id,
        title: book.title,
        author: book.author,
        coverUrl: book.coverImage?.url ? "http://localhost:1337" + book.coverImage.url : null
      }
    }).filter(b => b)

    books.sort((a, b) => a[sortKey].localeCompare(b[sortKey], "sv"))

    container.innerHTML = ""

    books.forEach(b => {
      const card = document.createElement("div")
      card.classList.add("book-card")

      let imageHtml
      if (b.coverUrl) {
        imageHtml = '<img src="' + b.coverUrl + '" alt="' + b.title + '" />'
      } else {
        imageHtml = '<div class="no-image">Bild kunde ej hämtas</div>'
      }

      card.innerHTML = imageHtml +
        '<h3>' + b.title + '</h3>' +
        '<p>' + b.author + '</p>' +
        '<button class="remove-btn" data-entry-id="' + b.entryId + '">Ta bort</button>'

      container.appendChild(card)

      const removeBtn = card.querySelector(".remove-btn")
      removeBtn.addEventListener("click", async () => {
        try {
          const res = await fetch("http://localhost:1337/api/reading-lists/" + b.entryId, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` }
          })

          if (!res.ok) {
            const errBody = await res.json().catch(() => null)
            const msg = errBody?.error?.message || res.statusText
            alert("kunde inte ta bort: " + msg)
            return
          }

          card.remove()
          removedEntries.push(b.entryId)
          localStorage.setItem("removedEntries", JSON.stringify(removedEntries))
        } catch (err) {
          console.error("fel vid borttagning", err)
          alert("nätverksfel vid borttagning")
        }
      })
    })
  } catch (err) {
    console.error("fel vid laddning av läslista", err)
    container.innerHTML = "<p>kunde inte ladda din att-läsa-lista</p>"
  }
}

async function loadRatings(userId, token) {
  const container = document.getElementById("rated-books")
  const sortKey = document.getElementById("sort-ratings").value

  try {
    const url = "http://localhost:1337/api/ratings?filters[users_permissions_user][id][$eq]=" + userId + "&populate=book.coverImage"
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (!res.ok) throw new Error("kunde inte hämta betyg")
    const json = await res.json()
    const entries = json.data || []

    const ratings = entries.map(entry => {
      const book = entry.book
      if (!book) return null
      return {
        title: book.title,
        author: book.author,
        coverUrl: book.coverImage?.url ? "http://localhost:1337" + book.coverImage.url : null,
        score: entry.score
      }
    }).filter(r => r)

    ratings.sort((a, b) => {
      if (sortKey === "score") return b.score - a.score
      return a[sortKey].localeCompare(b[sortKey], "sv")
    })

    container.innerHTML = ""

    ratings.forEach(r => {
      const card = document.createElement("div")
      card.classList.add("book-card")

      let imageHtml
      if (r.coverUrl) {
        imageHtml = '<img src="' + r.coverUrl + '" alt="' + r.title + '" />'
      } else {
        imageHtml = '<div class="no-image">Bild kunde ej hämtas</div>'
      }

      card.innerHTML = imageHtml +
        '<h3>' + r.title + '</h3>' +
        '<p>' + r.author + '</p>' +
        '<p><strong>Ditt betyg:</strong> ' + r.score + '</p>'

      container.appendChild(card)
    })
  } catch (err) {
    console.error("fel vid laddning av betyg", err)
    container.innerHTML = "<p>kunde inte ladda dina betyg</p>"
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  const token = localStorage.getItem("token")
  if (!token) {
    alert("du måste vara inloggad")
    window.location.href = "login.html"
    return
  }

  let userId
  try {
    userId = await fetchUserId(token)
  } catch (err) {
    console.error("kunde inte hämta användare", err)
    alert("kunde inte hämta användarinfo")
    return
  }

  await loadReadingList(userId, token)
  await loadRatings(userId, token)

  document.getElementById("sort-readlist").addEventListener("change", () => {
    loadReadingList(userId, token)
  })

  document.getElementById("sort-ratings").addEventListener("change", () => {
    loadRatings(userId, token)
  })
})
