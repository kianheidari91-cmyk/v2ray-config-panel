let currentConfigId = null;

// Tab switching
function switchTab(tab) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
  
  document.getElementById(tab + 'Tab').classList.add('active');
  event.target.classList.add('active');
}

// Register
async function handleRegister(event) {
  event.preventDefault();
  const username = document.getElementById('registerUsername').value;
  const password = document.getElementById('registerPassword').value;
  const confirmPassword = document.getElementById('registerConfirmPassword').value;
  const errorEl = document.getElementById('registerError');

  if (password !== confirmPassword) {
    errorEl.textContent = 'رمز عبور مطابقت ندارد';
    return;
  }

  try {
    const response = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json();
    if (response.ok) {
      alert('ثبت نام موفق! اکنون وارد شوید');
      document.getElementById('registerUsername').value = '';
      document.getElementById('registerPassword').value = '';
      document.getElementById('registerConfirmPassword').value = '';
      switchTab('login');
    } else {
      errorEl.textContent = data.error || 'خطا در ثبت نام';
    }
  } catch (error) {
    errorEl.textContent = 'خطا در ارتباط با سرور';
  }
}

// Login
async function handleLogin(event) {
  event.preventDefault();
  const username = document.getElementById('loginUsername').value;
  const password = document.getElementById('loginPassword').value;
  const errorEl = document.getElementById('loginError');

  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json();
    if (response.ok) {
      showDashboard(data.user.username);
      loadUserConfigs();
    } else {
      errorEl.textContent = data.error || 'خطا در ورود';
    }
  } catch (error) {
    errorEl.textContent = 'خطا در ارتباط با سرور';
  }
}

// Logout
async function handleLogout() {
  try {
    await fetch('/api/logout', { method: 'POST' });
    hideDashboard();
  } catch (error) {
    alert('خطا در خروج');
  }
}

// Show dashboard
function showDashboard(username) {
  document.getElementById('authSection').style.display = 'none';
  document.getElementById('dashboardSection').style.display = 'block';
  document.getElementById('currentUser').textContent = `خوش آمدید، ${username}`;
}

// Hide dashboard
function hideDashboard() {
  document.getElementById('authSection').style.display = 'flex';
  document.getElementById('dashboardSection').style.display = 'none';
  document.getElementById('loginUsername').value = '';
  document.getElementById('loginPassword').value = '';
}

// Add new user
async function handleAddUser(event) {
  event.preventDefault();
  const username = document.getElementById('newUsername').value;
  const dataLimit = document.getElementById('dataLimit').value;
  const expiryDate = document.getElementById('expiryDate').value;
  const errorEl = document.getElementById('addUserError');

  try {
    const response = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, dataLimit, expiryDate })
    });

    const data = await response.json();
    if (response.ok) {
      alert('کاربر با موفقیت اضافه شد');
      document.getElementById('newUsername').value = '';
      document.getElementById('dataLimit').value = '';
      document.getElementById('expiryDate').value = '';
      errorEl.textContent = '';
      loadUserConfigs();
    } else {
      errorEl.textContent = data.error || 'خطا در افزودن کاربر';
    }
  } catch (error) {
    errorEl.textContent = 'خطا در ارتباط با سرور';
  }
}

// Load user configs
async function loadUserConfigs() {
  try {
    const response = await fetch('/api/users');
    const data = await response.json();

    if (response.ok) {
      displayUserConfigs(data.configs);
    }
  } catch (error) {
    console.error('خطا در بارگذاری کانفیگ‌ها:', error);
  }
}

// Display configs
function displayUserConfigs(configs) {
  const container = document.getElementById('usersList');

  if (configs.length === 0) {
    container.innerHTML = '<p>هیچ کاربری اضافه نشده است</p>';
    return;
  }

  container.innerHTML = configs.map(config => `
    <div class="user-card">
      <h3>${config.username}</h3>
      <div class="user-card-info">
        <p><strong>حجم:</strong> ${config.data_limit} GB</p>
        <p><strong>تاریخ انقضا:</strong> ${new Date(config.expiry_date).toLocaleDateString('fa-IR')}</p>
        <p><strong>تاریخ ایجاد:</strong> ${new Date(config.created_at).toLocaleDateString('fa-IR')}</p>
      </div>
      <div class="user-card-actions">
        <button onclick="viewConfig('${config.id}')">مشاهده کانفیگ</button>
        <button class="delete-btn" onclick="deleteConfig('${config.id}')">حذف</button>
      </div>
    </div>
  `).join('');
}

// View config
async function viewConfig(configId) {
  try {
    const response = await fetch(`/api/config/${configId}`);
    const data = await response.json();

    if (response.ok) {
      currentConfigId = configId;
      const configJson = JSON.stringify(data.config, null, 2);
      document.getElementById('configDisplay').textContent = configJson;
      document.getElementById('configModal').style.display = 'block';
    }
  } catch (error) {
    alert('خطا در بارگذاری کانفیگ');
  }
}

// Delete config
async function deleteConfig(configId) {
  if (!confirm('آیا مطمئن هستید؟')) return;

  try {
    const response = await fetch(`/api/config/${configId}`, {
      method: 'DELETE'
    });

    if (response.ok) {
      alert('کاربر با موفقیت حذف شد');
      loadUserConfigs();
    }
  } catch (error) {
    alert('خطا در حذف کاربر');
  }
}

// Close modal
function closeModal() {
  document.getElementById('configModal').style.display = 'none';
}

// Copy to clipboard
function copyToClipboard() {
  const text = document.getElementById('configDisplay').textContent;
  navigator.clipboard.writeText(text).then(() => {
    alert('کپی شد');
  });
}

// Download config
function downloadConfig() {
  const text = document.getElementById('configDisplay').textContent;
  const element = document.createElement('a');
  element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(text));
  element.setAttribute('download', 'v2ray-config.json');
  element.style.display = 'none';
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
}

// Close modal when clicking outside
window.onclick = function(event) {
  const modal = document.getElementById('configModal');
  if (event.target == modal) {
    modal.style.display = 'none';
  }
}
