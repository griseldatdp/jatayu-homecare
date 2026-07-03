document.addEventListener('DOMContentLoaded', function () {
  let kategoriAktif = 'Semua';

  const searchInput = document.getElementById('searchInput');
  const filterButtons = document.querySelectorAll('.filter-btn');
  const layananCards = document.querySelectorAll('.layanan-card');

  function jalankanFilterLayanan() {
    const keyword = searchInput ? searchInput.value.toLowerCase().trim() : '';

    layananCards.forEach(function (card) {
      const kategori = card.getAttribute('data-kategori') || '';
      const isiCard = card.innerText.toLowerCase();

      const cocokKategori = kategoriAktif === 'Semua' || kategori === kategoriAktif;
      const cocokSearch = keyword === '' || isiCard.includes(keyword);

      if (cocokKategori && cocokSearch) {
        card.style.setProperty('display', 'flex', 'important');
      } else {
        card.style.setProperty('display', 'none', 'important');
      }
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', jalankanFilterLayanan);
    searchInput.addEventListener('keyup', jalankanFilterLayanan);
  }

  filterButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      kategoriAktif = this.getAttribute('data-filter') || 'Semua';

      filterButtons.forEach(function (btn) {
        btn.classList.remove('active');
      });

      this.classList.add('active');
      jalankanFilterLayanan();
    });
  });

  window.filterLayanan = function (kategori) {
    kategoriAktif = kategori || 'Semua';
    jalankanFilterLayanan();
  };
});

/* ================= POPUP WHATSAPP ================= */
function toggleWaPopup() {
  const popup = document.getElementById('waPopup');
  if (popup) {
    popup.classList.toggle('show');
  }
}

/* ================= POPUP WEBSITE RSA UGM ================= */
function toggleWebsitePopup() {
  const popup = document.getElementById('websitePopup');
  if (popup) {
    popup.classList.toggle('show');
  }
}

/* ================= CLOSE POPUP SAAT KLIK AREA LUAR ================= */
document.addEventListener('click', function (event) {
  const websitePopup = document.getElementById('websitePopup');
  const waPopup = document.getElementById('waPopup');

  if (websitePopup && event.target === websitePopup) {
    websitePopup.classList.remove('show');
  }

  if (waPopup && event.target === waPopup) {
    waPopup.classList.remove('show');
  }
});