let BASE_URL = 'https://gorest.co.in/public/v3';

let api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// В каждый запрос подставляем токен из cookies
api.interceptors.request.use(function (config) {
  let token = getCookie('gorest_token');
  if (token) {
    config.headers.Authorization = 'Bearer ' + token;
  }
  return config;
});

// Получить список пользователей
async function fetchUsers() {
  let response = await api.get('/users', {
    params: {
      'page[size]': 50,
    },
  });
  return response.data;
}

// Создать пользователя
async function createUser(userData) {
  let response = await api.post('/users', userData);
  return response.data;
}

// Получить список постов с фильтрами и пагинацией
async function fetchPosts(options) {
  let params = {
    'page[number]': options.page,
    'page[size]': options.size,
    sort: options.sort,
  };

  if (options.status) {
    params['filter[status]'] = options.status;
  }
  if (options.userId) {
    params['filter[user_id]'] = options.userId;
  }

  let response = await api.get('/posts', { params: params });
  return response.data;
}

// Получить один пост по id
async function fetchPostById(postId) {
  let response = await api.get('/posts/' + postId);
  return response.data;
}

// Получить комментарии поста (отдельным запросом)
async function fetchComments(postId) {
  let response = await api.get('/comments', {
    params: {
      'filter[post_id]': postId,
    },
  });
  return response.data;
}

// Создать пост
async function createPost(postData) {
  let response = await api.post('/posts', postData);
  return response.data;
}
