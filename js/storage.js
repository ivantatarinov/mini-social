function setCookie(name, value, days) {
  let expires = '';
  if (days) {
    let date = new Date();
    date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
    expires = '; expires=' + date.toUTCString();
  }
  document.cookie = name + '=' + encodeURIComponent(value || '') + expires + '; path=/';
}

// cookie 
function getCookie(name) {
  let cookies = document.cookie.split(';');
  for (let i = 0; i < cookies.length; i++) {
    let parts = cookies[i].trim().split('=');
    if (parts[0] === name) {
      return decodeURIComponent(parts[1] || '');
    }
  }
  return '';
}

// пользователь хранится в localStorage
function getSavedUser() {
  let raw = localStorage.getItem('current_user');
  return raw ? JSON.parse(raw) : null;
}

function saveUserToStorage(user) {
  localStorage.setItem('current_user', JSON.stringify(user));
}

// лайк хранятся в localStorage
function getSavedLikes() {
  let raw = localStorage.getItem('post_likes');
  return raw ? JSON.parse(raw) : [];
}

function saveLikesToStorage(likes) {
  localStorage.setItem('post_likes', JSON.stringify(likes));
}

// Кеш списка пользователей (чтобы открывалось мгновенно)
function getUsersCache() {
  let raw = localStorage.getItem('users_cache');
  return raw ? JSON.parse(raw) : null;
}

function saveUsersCache(users) {
  localStorage.setItem('users_cache', JSON.stringify(users));
}
