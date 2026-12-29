
let currentPage = 1;
let pageSize = 10;
let filterStatus = '';
let filterUserId = '';
let sortValue = '-created_at';
let allUsers = [];

let likes = getSavedLikes();
let currentUser = getSavedUser();

let alertBox = document.getElementById('alertBox');
let tokenInput = document.getElementById('tokenInput');
let saveTokenBtn = document.getElementById('saveTokenBtn');
let headerUserName = document.getElementById('headerUserName');

let postsList = document.getElementById('postsList');
let paginationEl = document.getElementById('pagination');
let filterStatusSelect = document.getElementById('filterStatus');
let filterUserSelect = document.getElementById('filterUser');
let sortPostsSelect = document.getElementById('sortPosts');

let postDetailContainer = document.getElementById('postDetailContainer');
let usersList = document.getElementById('usersList');
let createPostForm = document.getElementById('createPostForm');
let postAuthorSelect = document.getElementById('postAuthorSelect');
let createUserForm = document.getElementById('createUserForm');


function showAlert(message, type) {
  let alertType = type || 'success';
  alertBox.textContent = message;
  alertBox.className = 'alert alert--' + alertType;
  setTimeout(function () {
    alertBox.classList.add('hidden');
  }, 4000);
}


function switchTab(tabName) {
  let sections = document.querySelectorAll('.tab-section');
  for (let i = 0; i < sections.length; i++) {
    sections[i].classList.add('hidden');
  }
  let buttons = document.querySelectorAll('.nav__btn');
  for (let i = 0; i < buttons.length; i++) {
    if (buttons[i].dataset.tab === tabName) {
      buttons[i].classList.add('active');
    } else {
      buttons[i].classList.remove('active');
    }
  }
  document.getElementById('tab-' + tabName).classList.remove('hidden');
}

// Поставить или убрать лайк
function toggleLike(postId) {
  let index = likes.indexOf(postId);
  if (index === -1) {
    likes.push(postId);
  } else {
    likes.splice(index, 1);
  }
  saveLikesToStorage(likes);
}

// Найти имя автора по id
function getUserNameById(userId) {
  for (let i = 0; i < allUsers.length; i++) {
    if (String(allUsers[i].id) === String(userId)) {
      return allUsers[i].name;
    }
  }
  return 'Автор ID: ' + userId;
}


// Сначала показываем список из кеша, потом обновляем с сервера
function renderUsers(users) {
  usersList.innerHTML = '';
  filterUserSelect.innerHTML = '<option value="">Все авторы</option>';
  postAuthorSelect.innerHTML = '<option value="">Выберите пользователя...</option>';

  if (users.length === 0) {
    usersList.innerHTML = '<p>Пользователей пока нет</p>';
    return;
  }

  users.forEach(function (user) {
    let card = document.createElement('div');
    card.className = 'card user-card';
    card.innerHTML =
      '<div class="user-card__name"></div>' +
      '<div class="user-card__email"></div>' +
      '<div>Статус: ' + user.status + '</div>';
    card.querySelector('.user-card__name').textContent = user.name;
    card.querySelector('.user-card__email').textContent = user.email;
    usersList.appendChild(card);

    // Добавляем автора в оба списка 
    let opt1 = document.createElement('option');
    opt1.value = user.id;
    opt1.textContent = user.name;
    filterUserSelect.appendChild(opt1);

    let opt2 = document.createElement('option');
    opt2.value = user.id;
    opt2.textContent = user.name;
    postAuthorSelect.appendChild(opt2);
  });

  if (currentUser) {
    postAuthorSelect.value = currentUser.id;
  }
}

async function loadUsers() {
  let cached = getUsersCache();
  if (cached) {
    allUsers = cached;
    renderUsers(allUsers);
  } else {
    usersList.innerHTML = '<p>Загрузка пользователей...</p>';
  }

  try {
    let res = await fetchUsers();
    let users = res.data || [];

    // Свой пользователь всегда должен быть в списке
    if (currentUser) {
      let exists = users.some(function (u) {
        return String(u.id) === String(currentUser.id);
      });
      if (!exists) {
        users.unshift(currentUser);
      }
    }

    allUsers = users;
    saveUsersCache(users);
    renderUsers(allUsers);
  } catch (error) {
    if (!cached) {
      usersList.innerHTML = '<p>Ошибка загрузки пользователей. Проверьте интернет или токен.</p>';
    }
    showAlert('Ошибка при загрузке пользователей', 'error');
  }
}


async function loadPosts() {
  postsList.innerHTML = '<p>Загрузка постов...</p>';
  try {
    let res = await fetchPosts({
      page: currentPage,
      size: pageSize,
      status: filterStatus,
      userId: filterUserId,
      sort: sortValue,
    });
    let posts = res.data || [];
    renderPosts(posts);
    renderPagination(res.meta || {}, posts);
  } catch (error) {
    postsList.innerHTML = '<p>Не удалось загрузить посты. Проверьте подключение к GoRest.</p>';
    showAlert('Ошибка загрузки ленты', 'error');
  }
}

function renderPosts(posts) {
  postsList.innerHTML = '';

  if (posts.length === 0) {
    postsList.innerHTML = '<div class="card"><p>Постов пока нет</p></div>';
    return;
  }

  posts.forEach(function (post) {
    let isLiked = likes.includes(post.id);
    let authorName = getUserNameById(post.user_id);
    let draftBadge = post.status === 'draft' ? '<span class="badge-draft">На рассмотрении</span>' : '';
    let likedText = isLiked ? '❤️ Лайк' : '🤍 Лайк';
    let likedClass = isLiked ? 'liked' : '';

    let card = document.createElement('article');
    card.className = 'card post-card';
    card.innerHTML =
      '<div class="post-card__top">' +
        '<span class="post-card__author"></span>' +
        draftBadge +
      '</div>' +
      '<h3 class="post-card__title"></h3>' +
      '<p class="post-card__body"></p>' +
      '<div class="post-card__footer">' +
        '<button class="like-btn ' + likedClass + '" data-like-id="' + post.id + '">' + likedText + '</button>' +
        '<button class="btn btn--secondary btn--small" data-post-id="' + post.id + '">Подробнее</button>' +
      '</div>';

    card.querySelector('.post-card__author').textContent = authorName;
    card.querySelector('.post-card__title').textContent = post.title;
    card.querySelector('.post-card__body').textContent = post.body;
    postsList.appendChild(card);
  });
}


function renderPagination(meta, posts) {
  let pagination = meta.pagination || {};
  let totalPages = 0;

  if (pagination.total) {
    let perPage = pagination.per_page || pageSize;
    totalPages = Math.ceil(pagination.total / perPage);
  } else if (posts.length < pageSize) {
    totalPages = currentPage;
  } else {
    totalPages = currentPage + 1;
  }

  if (totalPages <= 1) {
    paginationEl.innerHTML = '';
    return;
  }

  let html = '<span class="page-info">Страница ' + currentPage + ' из ' + totalPages + '</span>';
  let prevDisabled = currentPage === 1 ? 'disabled' : '';
  html += '<button class="page-btn" data-page="' + (currentPage - 1) + '" ' + prevDisabled + '>‹</button>';

  let start = Math.max(1, currentPage - 2);
  let end = Math.min(totalPages, currentPage + 2);
  for (let i = start; i <= end; i++) {
    let activeClass = i === currentPage ? 'active' : '';
    html += '<button class="page-btn ' + activeClass + '" data-page="' + i + '">' + i + '</button>';
  }

  let nextDisabled = currentPage >= totalPages ? 'disabled' : '';
  html += '<button class="page-btn" data-page="' + (currentPage + 1) + '" ' + nextDisabled + '>›</button>';

  paginationEl.innerHTML = html;
}


async function openPostDetail(postId) {
  switchTab('post-detail');
  postDetailContainer.innerHTML = '<div class="card"><p>Загрузка...</p></div>';

  try {
    let post = await fetchPostById(postId);

    let comments = [];
    try {
      let commentsRes = await fetchComments(postId);
      comments = commentsRes.data || [];
    } catch (error) {
    }

    let draftBadge = post.status === 'draft' ? '<span class="badge-draft">На рассмотрении</span>' : '';
    let card = document.createElement('div');
    card.className = 'card';
    card.innerHTML =
      '<div class="post-card__top mb-20">' +
        '<div class="post-card__author"></div>' +
        draftBadge +
      '</div>' +
      '<h1 class="mb-20"></h1>' +
      '<p class="mb-20"></p>' +
      '<div class="comments-section">' +
        '<h3 class="mb-20">Комментарии (' + comments.length + ')</h3>' +
        '<div id="commentsList"></div>' +
      '</div>';

    card.querySelector('.post-card__author').textContent = 'Автор: ' + getUserNameById(post.user_id);
    card.querySelector('h1').textContent = post.title;
    card.querySelector('p').textContent = post.body;

    let commentsList = card.querySelector('#commentsList');
    if (comments.length === 0) {
      commentsList.innerHTML = '<p>Комментариев пока нет</p>';
    } else {
      comments.forEach(function (comment) {
        let item = document.createElement('div');
        item.className = 'comment-item';
        item.innerHTML =
          '<div class="comment-item__author"></div>' +
          '<div class="comment-item__body"></div>';
        item.querySelector('.comment-item__author').textContent = comment.name || 'Аноним';
        item.querySelector('.comment-item__body').textContent = comment.body;
        commentsList.appendChild(item);
      });
    }

    postDetailContainer.innerHTML = '';
    postDetailContainer.appendChild(card);
  } catch (error) {
    postDetailContainer.innerHTML = '<div class="card"><p>Ошибка загрузки поста</p></div>';
    showAlert('Не удалось загрузить пост', 'error');
  }
}



// Кнопки навигации
let navButtons = document.querySelectorAll('.nav__btn');
for (let i = 0; i < navButtons.length; i++) {
  navButtons[i].addEventListener('click', function () {
    let tab = navButtons[i].dataset.tab;
    switchTab(tab);
    if (tab === 'feed') loadPosts();
    if (tab === 'users') loadUsers();
  });
}

// Лайки и «Подробнее» — один обработчик на всю ленту
postsList.addEventListener('click', function (e) {
  let likeBtn = e.target.closest('.like-btn');
  if (likeBtn) {
    toggleLike(likeBtn.dataset.likeId);
    likeBtn.classList.toggle('liked');
    likeBtn.textContent = likeBtn.classList.contains('liked') ? '❤️ Лайк' : '🤍 Лайк';
    return;
  }
  let detailBtn = e.target.closest('[data-post-id]');
  if (detailBtn) {
    openPostDetail(detailBtn.dataset.postId);
  }
});

// Кнопки пагинации
paginationEl.addEventListener('click', function (e) {
  let btn = e.target.closest('.page-btn');
  if (btn && !btn.disabled) {
    currentPage = Number(btn.dataset.page);
    loadPosts();
  }
});

// Фильтры: при смене сбрасываем на первую страницу
filterStatusSelect.addEventListener('change', function (e) {
  filterStatus = e.target.value;
  currentPage = 1;
  loadPosts();
});

filterUserSelect.addEventListener('change', function (e) {
  filterUserId = e.target.value;
  currentPage = 1;
  loadPosts();
});

sortPostsSelect.addEventListener('change', function (e) {
  sortValue = e.target.value;
  currentPage = 1;
  loadPosts();
});

document.getElementById('backToFeedBtn').addEventListener('click', function () {
  switchTab('feed');
  loadPosts();
});

document.getElementById('logoLink').addEventListener('click', function (e) {
  e.preventDefault();
  switchTab('feed');
  loadPosts();
});

// Сохранение токена
saveTokenBtn.addEventListener('click', async function () {
  let token = tokenInput.value.trim();
  if (!token) {
    showAlert('Введите токен', 'error');
    return;
  }
  setCookie('gorest_token', token, 30);
  showAlert('Токен сохранен в cookies');
  await loadUsers();
  loadPosts();
});

// Создание поста
createPostForm.addEventListener('submit', async function (e) {
  e.preventDefault();
  if (!getCookie('gorest_token')) {
    showAlert('Сначала сохраните Bearer-токен в шапке', 'error');
    return;
  }
  let postData = {
    user_id: postAuthorSelect.value,
    title: document.getElementById('postTitle').value.trim(),
    body: document.getElementById('postBody').value.trim(),
    status: document.getElementById('postStatus').value,
  };
  try {
    await createPost(postData);
    showAlert('Пост опубликован');
    createPostForm.reset();
    postAuthorSelect.value = currentUser ? currentUser.id : '';
    currentPage = 1;
    loadPosts();
  } catch (error) {
    showAlert('Не удалось создать пост. Проверьте токен и поля', 'error');
  }
});

// Создание пользователя
createUserForm.addEventListener('submit', async function (e) {
  e.preventDefault();
  if (!getCookie('gorest_token')) {
    showAlert('Сначала сохраните Bearer-токен в шапке', 'error');
    return;
  }
  let userData = {
    name: document.getElementById('userName').value.trim(),
    email: document.getElementById('userEmail').value.trim(),
    status: document.getElementById('userStatus').value,
  };
  try {
    let newUser = await createUser(userData);
    currentUser = newUser;
    saveUserToStorage(newUser);
    headerUserName.textContent = newUser.name;
    showAlert('Пользователь создан и сохранен');
    createUserForm.reset();
    loadUsers();
  } catch (error) {
    showAlert('Не удалось создать пользователя. Возможно, email уже занят', 'error');
  }
});


if (currentUser) {
  headerUserName.textContent = currentUser.name;
}
tokenInput.value = getCookie('gorest_token');
// Пользователи и посты грузим параллельно
loadUsers();
loadPosts();
