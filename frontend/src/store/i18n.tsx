import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

export type Lang = 'id' | 'en'

type Dict = Record<string, { id: string; en: string }>

// UI chrome strings. Word/content data still comes from the API in both languages.
const DICT: Dict = {
  // Nav
  'nav.hook': { id: 'Isyaratkan, Eja, Pelajari.', en: 'Sign It, Spell It, Learn It.' },
  'nav.tag': { id: 'Bahasa Inggris yang Menyenangkan melalui {sign}', en: 'Fun English through {sign}' },
  'sign.bisindo': { id: 'Bahasa Isyarat Indonesia (BISINDO)', en: 'Indonesian Sign Language (BISINDO)' },
  'sign.asl': { id: 'Bahasa Isyarat Amerika (ASL)', en: 'American Sign Language (ASL)' },
  'nav.home': { id: 'Beranda', en: 'Home' },
  'nav.cards': { id: 'Kartu Kata', en: 'Word Cards' },
  'nav.camera': { id: 'Kamera', en: 'Camera' },
  'nav.quiz': { id: 'Kuis', en: 'Quiz' },
  'nav.videos': { id: 'Video', en: 'Videos' },
  'nav.deck': { id: 'Koleksi', en: 'Deck' },
  'nav.signin': { id: 'Masuk', en: 'Sign In' },
  'nav.signout': { id: 'Keluar', en: 'Sign Out' },

  // Auth
  'auth.signin': { id: 'Masuk', en: 'Sign In' },
  'auth.register': { id: 'Buat Akun', en: 'Create Account' },
  'auth.subtitle': {
    id: 'Belajar Bahasa Inggris melalui {sign} bersama Smart Clusive',
    en: 'Learn English through {sign} with Smart Clusive',
  },
  'auth.name': { id: 'Nama', en: 'Name' },
  'auth.email': { id: 'Email', en: 'Email' },
  'auth.password': { id: 'Kata Sandi', en: 'Password' },
  'auth.namePlaceholder': { id: 'Nama lengkap', en: 'Full name' },
  'auth.emailPlaceholder': { id: 'nama@contoh.com', en: 'name@example.com' },
  'auth.errName': { id: 'Nama minimal 2 karakter.', en: 'Name must be at least 2 characters.' },
  'auth.errEmail': { id: 'Format email tidak valid.', en: 'Invalid email format.' },
  'auth.errPassword': { id: 'Kata sandi wajib diisi.', en: 'Password is required.' },
  'auth.errTaken': { id: 'Email sudah terdaftar. Silakan masuk.', en: 'Email already registered. Please sign in.' },
  'auth.errInvalid': { id: 'Email atau kata sandi salah.', en: 'Wrong email or password.' },
  'auth.errGeneric': { id: 'Gagal memproses. Coba lagi.', en: 'Something went wrong. Try again.' },
  'auth.processing': { id: 'Memproses…', en: 'Processing…' },
  'auth.register.btn': { id: 'Daftar', en: 'Register' },
  'auth.haveAccount': { id: 'Sudah punya akun?', en: 'Already have an account?' },
  'auth.showPassword': { id: 'Tampilkan kata sandi', en: 'Show password' },
  'auth.hidePassword': { id: 'Sembunyikan kata sandi', en: 'Hide password' },
  'signy.hello': { id: 'Hello, {name}! 👋', en: 'Hello, {name}! 👋' },
  'signy.sub': { id: 'Ayo belajar bahasa Inggris hari ini!', en: "Let's learn English today!" },
  'signy.label': { id: 'Sapa Signy', en: 'Say hi to Signy' },
  'auth.noAccount': { id: 'Belum punya akun?', en: "Don't have an account?" },

  // Forgot password
  'auth.forgot': { id: 'Lupa kata sandi?', en: 'Forgot password?' },
  'auth.forgot.title': { id: 'Atur Ulang Kata Sandi', en: 'Reset Password' },
  'auth.forgot.subtitle': {
    id: 'Masukkan email akunmu. Kami akan mengirim kode 6 angka.',
    en: 'Enter your account email. We will send you a 6-digit code.',
  },
  'auth.forgot.sendBtn': { id: 'Kirim Kode', en: 'Send Code' },
  'auth.forgot.sent': {
    id: 'Jika {email} terdaftar, kode sudah dikirim. Cek juga folder spam. Kode berlaku 15 menit.',
    en: 'If {email} has an account, we sent a code. Check your spam folder too. The code expires in 15 minutes.',
  },
  'auth.forgot.code': { id: 'Kode dari Email', en: 'Code from Email' },
  'auth.forgot.checkBtn': { id: 'Periksa Kode', en: 'Check Code' },
  'auth.forgot.codeOk': {
    id: 'Kode benar! Sekarang buat kata sandi baru.',
    en: 'Code accepted! Now choose a new password.',
  },
  'auth.forgot.stepEmail': { id: 'Email', en: 'Email' },
  'auth.forgot.stepCode': { id: 'Kode', en: 'Code' },
  'auth.forgot.stepPassword': { id: 'Kata sandi baru', en: 'New password' },
  'auth.forgot.resend': { id: 'Kirim ulang kode', en: 'Resend code' },
  'auth.forgot.resendIn': { id: 'Kirim ulang dalam {s} detik', en: 'Resend in {s} s' },
  'auth.forgot.changeEmail': { id: 'Ganti email', en: 'Use another email' },
  'auth.errCode': { id: 'Masukkan kode 6 angka.', en: 'Enter the 6-digit code.' },
  'auth.errCodeInvalid': {
    id: 'Kode salah atau sudah kedaluwarsa. Minta kode baru jika perlu.',
    en: 'The code is wrong or has expired. Ask for a new code if needed.',
  },
  'auth.errEmailUnavailable': {
    id: 'Pengiriman email belum aktif. Hubungi gurumu.',
    en: 'Email sending is not set up yet. Please contact your teacher.',
  },
  'auth.newPassword': { id: 'Kata Sandi Baru', en: 'New Password' },
  'auth.confirmPassword': { id: 'Ulangi Kata Sandi Baru', en: 'Confirm New Password' },
  'auth.forgot.btn': { id: 'Atur Ulang Kata Sandi', en: 'Reset Password' },
  'auth.errPasswordShort': {
    id: 'Kata sandi minimal 6 karakter.',
    en: 'Password must be at least 6 characters.',
  },
  'auth.errPasswordMismatch': { id: 'Kata sandi tidak cocok.', en: 'Passwords do not match.' },
  'auth.backToSignin': { id: 'Kembali ke Masuk', en: 'Back to sign in' },

  // Common
  'common.loading': { id: 'Memuat…', en: 'Loading…' },
  'common.error': { id: 'Terjadi kesalahan', en: 'Something went wrong' },
  'common.retry': { id: 'Coba lagi', en: 'Try again' },
  'common.next': { id: 'Berikutnya', en: 'Next' },
  'common.finish': { id: 'Selesai', en: 'Finish' },
  'common.cancel': { id: 'Batal', en: 'Cancel' },
  'common.start': { id: 'Mulai', en: 'Start' },
  'common.startLearning': { id: 'Mulai Belajar', en: 'Start Learning' },

  // Theme toggle
  'theme.toDark': { id: 'Mode gelap', en: 'Dark mode' },
  'theme.toLight': { id: 'Mode terang', en: 'Light mode' },

  // Dashboard
  'dash.welcome': { id: 'Selamat datang', en: 'Welcome' },
  'dash.hi': { id: 'Halo, {name} 👋', en: 'Hi, {name} 👋' },
  'dash.lead': {
    id: 'Bangun kosakata Bahasa Inggris yang bisa kamu kenali dan isyaratkan sendiri dalam Bahasa Isyarat Indonesia (BISINDO).',
    en: 'Build English vocabulary you can both recognize and sign yourself in Indonesian Sign Language (BISINDO).',
  },
  'dash.viewDeck': { id: 'Lihat Koleksi', en: 'View Deck' },
  'dash.statLearned': { id: 'Kata Dipelajari', en: 'Words Learned' },
  'dash.statLearnedDesc': { id: 'di koleksimu', en: 'in your deck' },
  'dash.statMastered': { id: 'Dikuasai', en: 'Mastered' },
  'dash.statMasteredDesc': { id: 'mastery 4+', en: 'mastery 4+' },
  'nav.signLang': { id: 'Pilih bahasa isyarat', en: 'Choose sign language' },
  'sp.secondHand': { id: 'Huruf {x} memakai dua tangan. Tangan keduamu belum terlihat.', en: 'The letter {x} uses two hands. Your second hand is not visible yet.' },
  'sp.guideOne': { id: 'Letakkan tangan di sini', en: 'Keep your hand here' },
  'sp.liveNoteAsl': { id: 'Kamera diproses di perangkatmu. J dan Z dinilai sebagai pose diam.', en: 'Camera frames stay on your device. J and Z are graded as still poses.' },
  'sp.guide': { id: 'Letakkan kedua tangan di sini', en: 'Keep both hands here' },
  'sp.errModel': { id: 'Model {lang} gagal dimuat. Periksa koneksi lalu coba lagi.', en: 'Could not load the {lang} model. Check your connection and retry.' },
  'sp.dark': { id: 'Ruangan terlalu gelap. Nyalakan lampu atau hadap ke cahaya.', en: 'Too dark. Turn on a light or face a light source.' },
  'fs.unverified': { id: 'Foto dilihat dari depan. Belum diperiksa GERKATIN.', en: 'Photos are seen from the front. Not yet reviewed by GERKATIN.' },
  'vid.none': { id: 'Video BISINDO belum tersedia.', en: 'No BISINDO videos yet.' },
  'cam.hintPhoto': { id: 'Izinkan kamera agar kamu bisa memotret objek.', en: 'Allow the camera so you can photograph an object.' },
  'vid.noneHint': { id: 'Sambil menunggu, kamu bisa belajar lewat Kartu Kata.', en: 'Meanwhile, you can learn with Word Cards.' },
  'cam.flip': { id: 'Ganti kamera', en: 'Switch camera' },
  'cap.introTitle': { id: 'Foto benda di sekitarmu', en: 'Photograph something around you' },
  'cap.introText': { id: 'Letakkan benda di tempat terang. Usahakan wajah tidak ikut terfoto.', en: 'Put the object somewhere bright. Try to keep faces out of the photo.' },
  'cap.startCamera': { id: 'Mulai Kamera', en: 'Start Camera' },
  'cap.reviewTitle': { id: 'Pakai foto ini?', en: 'Use this photo?' },
  'cap.usePhoto': { id: 'Ya, pakai', en: 'Yes, use it' },
  'cap.boxHint': { id: 'Letakkan benda di dalam kotak', en: 'Put the object inside the box' },
  'cap.suggest': { id: 'Apakah ini…', en: 'Is it…' },
  'cap.search': { id: 'Cari benda…', en: 'Search objects…' },
  'cap.noMatch': { id: 'Benda itu belum ada di daftar.', en: 'That object is not in the list yet.' },
  'cap.dark': { id: 'Terlalu gelap untuk difoto. Cari tempat yang lebih terang.', en: 'Too dark for a photo. Find a brighter spot.' },
  'cap.notThis': { id: 'Bukan ini?', en: 'Not this?' },
  'cap.pickTitle': { id: 'Benda apa yang kamu foto?', en: 'What did you photograph?' },
  'cap.errDetect': { id: 'Foto gagal diproses. Periksa koneksi lalu coba lagi.', en: 'Could not process the photo. Check your connection and try again.' },
  'cap.errSave': { id: 'Kata gagal disimpan. Coba lagi.', en: 'Could not save the word. Try again.' },
  'dash.statToQuiz': { id: 'Menuju Kuis', en: 'Until Quiz' },
  'dash.statToQuizDesc': { id: 'kata lagi untuk membuka kuis', en: 'more words to unlock the quiz' },
  'dash.statQuizOpen': { id: 'Kuis sudah terbuka', en: 'Quiz unlocked' },
  'dash.leadShort': { id: 'Yuk lanjut belajar hari ini.', en: "Let's keep learning today." },
  'dash.nextEyebrow': { id: 'Langkah berikutnya', en: 'Next step' },
  'dash.nextLearnTitle': { id: 'Pelajari kata baru', en: 'Learn new words' },
  'dash.nextLearnSub': { id: '{n} kata lagi untuk membuka kuis', en: '{n} more words to unlock the quiz' },
  'dash.nextLearnCta': { id: 'Mulai', en: 'Start' },
  'dash.nextReviewTitle': { id: 'Latih kata yang belum dikuasai', en: 'Practise words you have not mastered' },
  'dash.nextReviewSub': { id: '{n} kata siap dilatih lewat kuis', en: '{n} words ready to practise in a quiz' },
  'dash.nextReviewCta': { id: 'Latihan', en: 'Practise' },
  'dash.nextMoreTitle': { id: 'Semua kata sudah dikuasai! 🎉', en: 'Every word mastered! 🎉' },
  'dash.nextMoreSub': { id: '{n} kata dikuasai. Tambah kata baru?', en: '{n} words mastered. Add new ones?' },
  'dash.streakUnit': { id: 'hari beruntun', en: 'day streak' },
  'dash.streakHint': { id: 'Hari berturut-turut kamu mempelajari kata baru', en: 'Consecutive days you learned a new word' },
  'dash.wordsUnit': { id: 'kata', en: 'words' },
  'dash.masteredN': { id: '{n} dikuasai', en: '{n} mastered' },
  'dash.chooseActivity': { id: 'Mau belajar apa hari ini?', en: 'What will you learn today?' },
  'dash.actCards': { id: 'Tebak arti, lalu eja dengan isyarat', en: 'Guess the meaning, then sign it' },
  'dash.actCamera': { id: 'Foto benda di sekitarmu', en: 'Photograph things around you' },
  'dash.actQuiz': { id: 'Uji kata yang sudah kamu pelajari', en: 'Test the words you learned' },
  'dash.actQuizLocked': { id: 'Pelajari {n} kata lagi untuk membuka', en: 'Learn {n} more words to unlock' },
  'dash.actVideo': { id: 'Tonton pelajaran isyarat', en: 'Watch sign lessons' },
  'dash.howTitle': { id: 'Cara bermain', en: 'How it works' },
  'dash.how1': { id: 'Tebak arti kata dalam Bahasa Inggris', en: 'Guess the English word' },
  'dash.how2': { id: 'Eja katanya dengan isyarat di kamera', en: 'Spell it with signs on camera' },
  'dash.how3': { id: 'Kumpulkan kata dan buka kuis', en: 'Collect words and unlock the quiz' },
  'dash.recentWords': { id: 'Kata terakhirmu', en: 'Your latest words' },
  'dash.seeAll': { id: 'Lihat semua', en: 'See all' },
  'dash.emptyDeck': { id: 'Belum ada kata. Mulai dari Kartu Kata di atas.', en: 'No words yet. Start with Word Cards above.' },
  'dash.moreActivities': { id: 'Aktivitas lain', en: 'More activities' },
  'dash.features': { id: 'Fitur', en: 'Features' },
  'dash.errDeck': { id: 'Gagal memuat koleksi.', en: 'Failed to load deck.' },
  'feat.cards.title': { id: 'Kartu Kata', en: 'Word Cards' },
  'feat.cards.desc': { id: 'Tebak arti kata lalu isyaratkan.', en: 'Guess the meaning, then sign it.' },
  'feat.camera.title': { id: 'Kamera', en: 'Camera' },
  'feat.camera.desc': { id: 'Foto objek dan pelajari isyaratnya.', en: 'Photograph objects and learn their signs.' },
  'feat.quiz.title': { id: 'Kuis', en: 'Quiz' },
  'feat.quiz.desc': { id: 'Uji kata, huruf, dan angka.', en: 'Test words, letters and numbers.' },
  'feat.videos.title': { id: 'Video', en: 'Videos' },
  'feat.videos.desc': { id: 'Pelajaran BISINDO.', en: 'BISINDO lessons.' },

  // Deck
  'deck.eyebrow': { id: 'Koleksi', en: 'Deck' },
  'deck.title': { id: 'Kata yang Kamu Kuasai', en: 'Words You Have Learned' },
  'deck.lead': {
    id: 'Sumber utama untuk kuis. Kuasai kata dengan menjawab kuis dengan benar.',
    en: 'The source for quizzes. Master words by answering quizzes correctly.',
  },
  'deck.mastered': { id: 'Dikuasai', en: 'Mastered' },
  'deck.emptyTitle': { id: 'Koleksi masih kosong', en: 'Your deck is empty' },
  'deck.emptyHint': {
    id: 'Pelajari kata pertamamu lewat Kartu Kata atau Kamera.',
    en: 'Learn your first word via Word Cards or Camera.',
  },

  // Cards (Feature 1)
  'cards.eyebrow': { id: 'Kartu Kata', en: 'Word Cards' },
  'cards.title': { id: 'Tebak & Isyaratkan', en: 'Guess & Sign' },
  'cards.step1': { id: 'Tebak', en: 'Guess' },
  'cards.step2': { id: 'Isyaratkan', en: 'Sign' },
  'cards.step3': { id: 'Selesai', en: 'Done' },
  'quiz.leadLang': { id: 'Jawab dengan isyarat {lang}. Soal diambil dari kata di koleksimu.', en: 'Answer with {lang} signs. Questions come from your deck.' },
  'cards.prompt': { id: 'Apa arti kata Indonesia ini?', en: 'What does this Indonesian word mean?' },
  'cards.indonesianLabel': { id: 'Bahasa Indonesia', en: 'Indonesian' },
  'cards.englishOptions': { id: 'Pilih arti dalam Bahasa Inggris:', en: 'Choose the English meaning:' },
  'cards.tryAgain': { id: 'Coba lagi — pilih opsi lain.', en: 'Try again — pick another option.' },
  'cards.correct': { id: 'Benar! Sekarang isyaratkan katanya.', en: 'Correct! Now sign the word.' },
  'cards.addedDeck': { id: '“{word}” ditambahkan ke koleksi {lang}!', en: '“{word}” added to your {lang} deck!' },
  'cards.duplicate': { id: 'Kata ini sudah ada di koleksi {lang}.', en: 'This word is already in your {lang} deck.' },
  'deck.all': { id: 'Semua', en: 'All' },
  'deck.whichLang': { id: 'Dipelajari dengan:', en: 'Learned with:' },
  'deck.untagged': { id: '{n} kata lama belum ditandai bahasanya.', en: '{n} earlier words have no language yet.' },
  'deck.tagNow': { id: 'Tandai sekarang', en: 'Tag them now' },
  'deck.emptyLang': { id: 'Belum ada kata {lang}', en: 'No {lang} words yet' },
  'deck.emptyLangHint': { id: 'Isyaratkan sebuah kata untuk menambahkannya ke sini.', en: 'Sign a word to add it here.' },
  'cards.nextCard': { id: 'Kartu Berikutnya', en: 'Next Card' },
  'cards.practiceAgain': { id: 'Latih Kata Ini Lagi', en: 'Practice this word again' },
  'cards.learnMore': { id: 'Pelajari Kata Lain', en: 'Learn more words' },
  'cards.errLoad': { id: 'Gagal memuat kartu.', en: 'Failed to load card.' },
  'nav.words': { id: 'Bank Kata', en: 'Word Bank' },
  'cat.title': { id: 'Pilih topik', en: 'Choose a topic' },
  'cat.lead': { id: 'Belajar kata sesuai tempat dan situasi. Tiap topik punya gambar untuk setiap kata.', en: 'Learn words by place and situation. Every word in a topic has a picture.' },
  'cat.progress': { id: '{a}/{b} kata', en: '{a}/{b} words' },
  'cat.continue': { id: 'Lanjutkan', en: 'Continue' },
  'cat.mixed': { id: 'Semua topik', en: 'All topics' },
  'cat.mixedSub': { id: 'Kata acak dari semua topik', en: 'Random words from every topic' },
  'cat.bankTitle': { id: 'Bank Kata', en: 'Word Bank' },
  'cat.bankSub': { id: 'Lihat semua {n} kata dengan gambarnya, lalu pilih kata yang mau dipelajari.', en: 'See all {n} words with their pictures and pick one to learn.' },
  'cat.bankCta': { id: 'Buka Bank Kata', en: 'Open the Word Bank' },
  'cat.back': { id: 'Kembali ke topik', en: 'Back to topics' },
  'cat.unknown': { id: 'Topik ini tidak ditemukan.', en: 'This topic does not exist.' },
  'cards.otherWord': { id: 'Kata lain', en: 'Another word' },
  'cards.wordPanel': { id: 'Kata', en: 'Word' },
  'cards.signPanel': { id: 'Isyarat', en: 'Signing' },
  'cards.waitTitle': { id: 'Kamera menunggu di sini', en: 'The camera waits here' },
  'cards.wait1': { id: 'Pilih gambar dan kata Inggris yang benar.', en: 'Pick the right picture and English word.' },
  'cards.wait2': { id: 'Kamera menyala: eja katanya dengan isyarat {lang}.', en: 'The camera turns on: fingerspell the word in {lang}.' },
  'cards.wait3': { id: 'Contoh bentuk tangan tampil di sebelah kiri.', en: 'The hand shapes to copy are shown on the left.' },
  'cards.keys': { id: 'Tekan 1–4 untuk memilih jawaban.', en: 'Press 1–4 to choose an answer.' },
  'cards.doneTitle': { id: 'Hebat, kamu berhasil!', en: 'Great, you did it!' },
  'cards.signedIt': { id: 'Sudah diisyaratkan!', en: 'Signed!' },
  'cards.errSave': { id: 'Kata belum tersimpan ke koleksi. Coba lagi nanti.', en: 'The word could not be saved to your deck. Try again later.' },
  'lg.signNow': { id: 'Isyaratkan sekarang ({lang})', en: 'Sign now ({lang})' },
  'lg.allDone': { id: 'Semua huruf selesai', en: 'All letters done' },
  'lg.count': { id: 'Huruf {a} dari {b}', en: 'Letter {a} of {b}' },
  'wb.eyebrow': { id: 'Bank Kata', en: 'Word Bank' },
  'wb.title': { id: 'Semua kata, per topik', en: 'Every word, by topic' },
  'wb.lead': { id: '{n} kata dengan gambar. Ketuk kata untuk mempelajari dan mengisyaratkannya.', en: '{n} words with pictures. Tap a word to learn and sign it.' },
  'wb.topics': { id: 'Topik', en: 'Topics' },
  'wb.search': { id: 'Cari kata (Inggris atau Indonesia)…', en: 'Search a word (English or Indonesian)…' },
  'wb.none': { id: 'Tidak ada kata untuk “{q}”.', en: 'No words match “{q}”.' },
  'wb.practice': { id: 'Latih topik ini', en: 'Practise this topic' },
  'wb.learnThis': { id: 'Pelajari kata ini', en: 'Learn this word' },
  'wb.learned': { id: 'Sudah dipelajari', en: 'Learned' },
  'dash.topics': { id: 'Topik kata', en: 'Word topics' },
  'dash.wordBank': { id: 'Bank Kata', en: 'Word Bank' },
  'qr.tip': { id: 'Tahan setiap huruf sampai diterima, lalu lanjut ke huruf berikutnya.', en: 'Hold each letter until it is accepted, then move on to the next one.' },

  // Capture (Feature 2)
  'cap.eyebrow': { id: 'Kamera', en: 'Camera' },
  'cap.title': { id: 'Foto & Pelajari Objek', en: 'Photograph & Learn Objects' },
  'cap.take': { id: '📸 Ambil Foto', en: '📸 Take Photo' },
  'cap.detecting': { id: 'Mendeteksi objek…', en: 'Detecting object…' },
  'cap.notFound': { id: 'Aku belum mengenali benda ini. Bantu aku, ya!', en: "I don't know this object yet. Help me out!" },
  'cap.notClassifiedHint': { id: 'Pilih bendanya dari daftar, atau foto ulang dengan cahaya lebih terang.', en: 'Choose the object from the list, or retake the photo in better light.' },
  'cap.retake': { id: 'Foto Ulang', en: 'Retake' },
  'cap.dict': { id: 'Kamus', en: 'Dictionary' },
  'cap.translated': { id: 'Terjemahan', en: 'Translated' },
  'cap.continueSign': { id: 'Lanjut Isyaratkan', en: 'Continue to Sign' },
  'cap.another': { id: 'Foto Objek Lain', en: 'Photograph Another' },

  // Quiz (Feature 3)
  'quiz.eyebrow': { id: 'Kuis', en: 'Quiz' },
  'quiz.choose': { id: 'Pilih Mode Kuis', en: 'Choose a Quiz Mode' },
  'quiz.lead': { id: 'Kuis diambil dari kata yang sudah kamu kuasai.', en: 'Quizzes are drawn from words you have learned.' },
  'quiz.running': { id: 'Kuis Berlangsung', en: 'Quiz in Progress' },
  'quiz.tooSmall': { id: 'Koleksimu belum cukup. Pelajari {n} kata lagi.', en: 'Your deck is too small. Learn {n} more words.' },
  'quiz.learnNow': { id: 'Belajar sekarang →', en: 'Learn now →' },
  'quiz.errStart': { id: 'Gagal memulai kuis.', en: 'Failed to start the quiz.' },
  'quiz.starting': { id: 'Memulai…', en: 'Starting…' },
  'quiz.mode.word.title': { id: 'Isyaratkan Kata', en: 'Sign the Word' },
  'quiz.mode.word.desc': { id: 'Eja seluruh kata dari koleksimu.', en: 'Spell out a whole word from your deck.' },
  'quiz.mode.letter.title': { id: 'Isyaratkan Huruf', en: 'Sign a Letter' },
  'quiz.mode.letter.desc': { id: 'Satu huruf per soal.', en: 'One letter per question.' },
  'quiz.mode.number.title': { id: 'Isyaratkan Angka', en: 'Sign a Number' },
  'quiz.mode.number.desc': { id: 'Angka 0–9.', en: 'Numbers 0–9.' },

  // QuizRunner
  'qr.word': { id: 'Kata', en: 'Word' },
  'qr.letter': { id: 'Huruf', en: 'Letter' },
  'qr.number': { id: 'Angka', en: 'Number' },
  'qr.signThis': { id: 'Isyaratkan {kind} ini:', en: 'Sign this {kind}:' },
  'qr.question': { id: 'Soal {a} / {b}', en: 'Question {a} / {b}' },
  'qr.score': { id: 'Skor: {a}/{b}', en: 'Score: {a}/{b}' },
  'qr.summary': { id: 'Benar {c} · Salah {i} · {p}%', en: 'Correct {c} · Wrong {i} · {p}%' },
  'qr.cantDo': { id: 'Tidak bisa? Lewati soal ini.', en: "Can't do it? Skip this question." },
  'qr.skip': { id: 'Lewati (salah)', en: 'Skip (wrong)' },

  // SignPad
  'sp.modelUnavailable': { id: 'Model pengenalan tidak tersedia. Coba lagi nanti.', en: 'The recognition model is unavailable. Please try again later.' },
  'sp.feedback.ready': { id: 'Tunjukkan isyarat berikutnya.', en: 'Show the next sign.' },
  'sp.feedback.no_hand': { id: 'Tangan belum terlihat. Posisikan di dalam kamera.', en: 'No hand detected. Keep your hand in the camera view.' },
  'sp.feedback.uncertain': { id: 'Belum yakin. Perjelas posisi jari dan arah telapak tangan.', en: 'Uncertain. Make your finger positions and palm direction clearer.' },
  'sp.feedback.different_sign': { id: 'Model melihat {x}. Coba lagi.', en: 'The model suggests {x}. Adjust your sign and try again.' },
  'sp.feedback.hold': { id: 'Tahan sebentar…', en: 'Hold briefly…' },
  'sp.feedback.accepted': { id: 'Diterima. Lanjutkan ke huruf berikutnya.', en: 'Accepted. Move to the next letter.' },
  'sp.feedback.release_hand': { id: 'Turunkan tangan sebentar, lalu ulangi huruf yang sama.', en: 'Lower your hand briefly, then sign the repeated letter again.' },
  'sp.feedback.complete': { id: 'Selesai!', en: 'Complete!' },
  'sp.feedback.model_unavailable': { id: 'Model tidak tersedia.', en: 'Recognition is unavailable.' },
  'sp.letter': { id: 'huruf', en: 'letter' },
  'sp.number': { id: 'angka', en: 'number' },
  'sp.word': { id: 'kata', en: 'word' },
  'sp.multiDigit': { id: 'Angka ditandatangani digit demi digit.', en: 'The number is signed digit by digit.' },
  'sp.success': { id: '{Kind} berhasil ditandatangani!', en: '{Kind} signed successfully!' },
  'sp.wrong': { id: 'Belum cocok. Isyaratkan {x} lalu coba lagi.', en: "Not a match. Sign {x} and try again." },
  'sp.signThe': { id: 'Isyaratkan {kind}: {x}', en: 'Sign the {kind}: {x}' },
  'sp.checking': { id: 'Memeriksa…', en: 'Checking…' },
  'sp.signBtn': { id: 'Isyaratkan “{x}”', en: 'Sign “{x}”' },
  'sp.simWrong': { id: 'Simulasikan salah', en: 'Simulate wrong' },
  'sp.mockNote': {
    id: 'Tombol di atas menggantikan pengenalan kamera nyata (mock SignService).',
    en: 'The buttons above stand in for real camera recognition (mock SignService).',
  },
  'sp.errGeneric': { id: 'Gagal membaca kamera. Coba lagi.', en: 'Failed to send frame. Try again.' },
  'sp.startPrompt': {
    id: 'Klik mulai, lalu tunjukkan tanganmu di depan kamera.',
    en: 'Click start, then show your hand in front of the camera.',
  },
  'sp.startBtn': { id: 'Mulai Isyaratkan', en: 'Start Signing' },
  'sp.stopBtn': { id: 'Berhenti', en: 'Stop' },
  'sp.liveNote': {
    id: 'Kamera diproses di perangkatmu, tidak dikirim ke server. Model mengenali huruf A–Z.',
    en: 'Camera frames stay on your device. The model recognizes letters A–Z.',
  },

  // Fingerspell reference
  'fs.ref': { id: 'Referensi jari untuk {word} ({lang})', en: 'Fingerspelling reference for {word} ({lang})' },
  'fs.letterN': { id: 'huruf {n}', en: 'letter {n}' },

  // Camera view
  'cam.needs': { id: 'Verifikasi isyarat membutuhkan kamera.', en: 'Sign verification requires the camera.' },
  'cam.allow': { id: 'Izinkan Kamera', en: 'Allow Camera' },
  'cam.requesting': { id: 'Meminta izin…', en: 'Requesting permission…' },
  'cam.denied': {
    id: 'Akses kamera ditolak. Aktifkan izin kamera di browser untuk melihat pratinjau.',
    en: 'Camera access denied. Enable the camera permission in your browser to see the preview.',
  },
  'cam.unavailable': {
    id: 'Kamera tidak tersedia di perangkat ini.',
    en: 'No camera is available on this device.',
  },
  'cam.hint': {
    id: 'Izinkan kamera agar model dapat mengenali isyaratmu.',
    en: 'Allow the camera so the model can recognize your signs.',
  },
  'cam.sampleObject': { id: 'contoh objek', en: 'sample object' },

  // Videos (Feature 5)
  'vid.eyebrow': { id: 'Video', en: 'Videos' },
  'vid.title': { id: 'Pelajaran Video {lang}', en: '{lang} Video Lessons' },
  'vid.lead': {
    id: 'Tonton sampai selesai untuk membuka kuis. Teks berbahasa Indonesia bisa dinyalakan/dimatikan.',
    en: 'Watch to the end to unlock the quiz. Indonesian captions can be toggled on/off.',
  },
  'vid.quizEyebrow': { id: 'Kuis Video', en: 'Video Quiz' },
  'vid.quizLetters': { id: 'Kuis Huruf', en: 'Letter Quiz' },
  'vid.quizNumbers': { id: 'Kuis Angka', en: 'Number Quiz' },
  'vid.quizWords': { id: 'Kuis Kata', en: 'Word Quiz' },
  'vid.done': { id: 'Video selesai ditonton.', en: 'Video watched to the end.' },
  'vid.startQuiz': { id: 'Mulai Kuis', en: 'Start Quiz' },
  'vid.errLoad': { id: 'Gagal memuat video.', en: 'Failed to load videos.' },
  'vid.captions': { id: 'Teks Indonesia', en: 'Indonesian captions' },
  'vid.pause': { id: 'Jeda', en: 'Pause' },
  'vid.resume': { id: 'Lanjut', en: 'Resume' },
  'vid.letters': { id: 'Huruf', en: 'Letters' },
  'vid.numbers': { id: 'Angka', en: 'Numbers' },
  'vid.words': { id: 'Kata', en: 'Words' },

  // Translate (Feature 4)
  'tr.eyebrow': { id: 'Terjemahan', en: 'Translation' },
  'tr.title': { id: 'Terjemahan Isyarat', en: 'Sign Translation' },
  'tr.review': { id: 'Dalam Peninjauan', en: 'Under Review' },
  'tr.reviewDesc': {
    id: 'Penerjemahan isyarat kamera → teks (BISINDO) masih dalam tahap riset dan belum tersedia pada versi ini.',
    en: 'Camera-to-text sign translation (BISINDO) is still research-stage and not available in this version.',
  },

  // Footer
  'footer.copy': { id: '© 2026 Smart Clusive · Bahasa Inggris yang Menyenangkan melalui {sign}', en: '© 2026 Smart Clusive · Fun English through {sign}' },
  'footer.tag': { id: 'Membuka akses ke dunia Tuli 🤟', en: 'Opening access to the Deaf world 🤟' },

  // Landing (public, pre-login)
  'land.badge': { id: '✋ Belajar sambil bermain', en: '✋ Learn while you play' },
  'land.title1': { id: 'Fun English', en: 'Fun English' },
  'land.title2': { id: 'through Indonesian Sign Language (BISINDO)', en: 'through Indonesian Sign Language (BISINDO)' },
  'land.lead': {
    id: 'Kenali kata, isyaratkan sendiri di depan kamera, dan kumpulkan kata baru — seru seperti bermain game.',
    en: 'Recognize words, sign them yourself on camera, and collect new words — as fun as playing a game.',
  },
  'land.learner': { id: 'Aku Pelajar', en: "I'm a Learner" },
  'land.haveAccount': { id: 'Sudah punya akun? Masuk', en: 'Already have an account? Sign in' },
  'land.chip1': { id: '🔤 Alfabet BISINDO', en: '🔤 BISINDO Alphabet' },
  'land.chip2': { id: '🃏 Kartu Kata', en: '🃏 Word Cards' },
  'land.chip3': { id: '🎯 Kuis seru', en: '🎯 Fun quizzes' },
  'land.chip4': { id: '📷 Belajar dari kamera', en: '📷 Learn from camera' },
  'land.signHi': { id: 'Halo!', en: 'Hi!' },

  // Gamified dashboard
  'dash.level': { id: 'Level {n}', en: 'Level {n}' },
  'dash.xp': { id: '{xp} XP', en: '{xp} XP' },
  'dash.streak': { id: 'Runtunan', en: 'Streak' },
  'dash.streakDays': { id: '{n} hari', en: '{n} days' },
  'dash.gems': { id: 'Permata', en: 'Gems' },
  'dash.continue': { id: 'Lanjutkan', en: 'Continue' },
  'dash.journey': { id: 'Perjalanan Belajarmu', en: 'Your Learning Journey' },
  'dash.warmup': { id: 'Pemanasan', en: 'Warm Up' },
  'dash.warmupMeta': { id: 'Kenali kata pertamamu', en: 'Recognize your first words' },
  'dash.nodeCardsMeta': { id: 'Tebak & isyaratkan kata', en: 'Guess & sign words' },
  'dash.nodeCaptureMeta': { id: 'Foto objek nyata', en: 'Photograph real objects' },
  'dash.nodeVideoMeta': { id: 'Tonton pelajaran BISINDO', en: 'Watch BISINDO lessons' },
  'dash.nodeQuizMeta': { id: 'Uji kemampuanmu', en: 'Test your skills' },
  'dash.locked': { id: 'Terkunci', en: 'Locked' },
  'dash.done': { id: 'Selesai', en: 'Done' },
  'dash.weekMon': { id: 'S', en: 'M' },
  'dash.weekTue': { id: 'S', en: 'T' },
  'dash.weekWed': { id: 'R', en: 'W' },
  'dash.weekThu': { id: 'K', en: 'T' },
  'dash.weekFri': { id: 'J', en: 'F' },
}

interface I18nState {
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: keyof typeof DICT | string, vars?: Record<string, string | number>) => string
}

const I18nCtx = createContext<I18nState | null>(null)
const LANG_KEY = 'sc.lang'

function interpolate(s: string, vars?: Record<string, string | number>) {
  if (!vars) return s
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`))
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem(LANG_KEY) as Lang) || 'id')

  const value = useMemo<I18nState>(
    () => ({
      lang,
      setLang(l) {
        localStorage.setItem(LANG_KEY, l)
        setLangState(l)
      },
      t(key, vars) {
        const entry = DICT[key as string]
        if (!entry) return String(key)
        return interpolate(entry[lang], vars)
      },
    }),
    [lang],
  )

  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>
}

export function useI18n(): I18nState {
  const ctx = useContext(I18nCtx)
  if (!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}
