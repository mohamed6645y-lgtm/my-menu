import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, getDocs, doc, setDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut, updateEmail, updatePassword } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// إعدادات Firebase الخاصة بك
const firebaseConfig = {
  apiKey: "AIzaSyAqzmVaomFwvsyEN4Y4l9kOVEpw3NWjb5Y",
  authDomain: "qahwati-menu.firebaseapp.com",
  projectId: "qahwati-menu",
  storageBucket: "qahwati-menu.firebasestorage.app",
  messagingSenderId: "198495934574",
  appId: "1:198495934574:web:20ab853b71f2410c282e7f",
  measurementId: "G-VRKM8C2K0G"
};

// تهيئة Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// إضافة واجهات الإدارة (Toolbar + Modals)
// إضافة واجهات الإدارة (Toolbar + Modals + Login Trigger)
document.body.insertAdjacentHTML('afterbegin', `
    <div id="admin-toolbar" class="admin-toolbar hidden">
        <span class="admin-status">🟢 وضع التعديل نشط</span>
        <div class="admin-btns">
            <button id="save-btn" class="btn-primary">حفظ المنيو</button>
            <button id="account-settings-btn" class="btn-secondary">⚙️ الحساب</button>
            <button id="logout-btn" class="btn-secondary">خروج</button>
        </div>
    </div>

    <button id="login-trigger" style="position:fixed; bottom:10px; right:10px; opacity:0.1; background:none; border:none; color:white; cursor:pointer; z-index:999;">Admin</button>

    <div id="login-modal" class="modal hidden">
        <div class="modal-content">
            <h3>تسجيل دخول المالك</h3>
            <input type="email" id="admin-email" placeholder="البريد الإلكتروني">
            <input type="password" id="admin-pass" placeholder="كلمة المرور">
            <button id="login-btn" class="btn-primary">دخول</button>
            <button id="close-modal" class="btn-secondary" style="margin-top:10px; width:100%;">إلغاء</button>
        </div>
    </div>

    <div id="settings-modal" class="modal hidden">
        <div class="modal-content">
            <h3>تحديث بيانات الحساب</h3>
            <p style="color: #b0a090; font-size: 11px; margin-bottom: 10px;">اترك الحقل فارغاً إذا كنت لا تريد تغييره</p>
            <input type="email" id="new-email" placeholder="الإيميل الجديد">
            <input type="password" id="new-pass" placeholder="كلمة المرور الجديدة">
            <button id="update-auth-btn" class="btn-primary">تحديث البيانات</button>
            <button id="close-settings" class="btn-secondary" style="margin-top:10px; width:100%;">إلغاء</button>
        </div>
    </div>
`);
// --- وظائف التحكم في وضع التعديل ---
function toggleEditMode(isAdmin) {
    const fields = document.querySelectorAll('.item-name, .item-desc, .price');
    fields.forEach(field => {
        field.contentEditable = isAdmin;
        field.style.borderBottom = isAdmin ? "1px dashed #d4a373" : "none";
    });

    document.getElementById('admin-toolbar').classList.toggle('hidden', !isAdmin);
    document.querySelectorAll('.add-item-btn').forEach(btn => btn.classList.toggle('hidden', !isAdmin));
}

// --- مزامنة المنيو مع السيرفر ---
async function syncMenu() {
    try {
        const querySnapshot = await getDocs(collection(db, "menu"));
        if (!querySnapshot.empty) {
            querySnapshot.forEach((docSnap) => {
                const catId = docSnap.id;
                const items = docSnap.data().items;
                const container = document.querySelector(`#${catId} .items-container`);
                if (container && items) {
                    container.innerHTML = items.map(item => `
                        <div class="menu-card">
                            <div class="card-info">
                                <h3 class="item-name">${item.name}</h3>
                                <p class="item-desc">${item.desc}</p>
                            </div>
                            <div class="card-price">
                                <span class="price">${item.price}</span>
                                <span class="currency">سعر</span>
                            </div>
                        </div>
                    `).join('');
                }
            });
        }
        toggleEditMode(!!auth.currentUser);
    } catch (e) { console.error("Error syncing menu:", e); }
}

// مراقبة حالة تسجيل الدخول
onAuthStateChanged(auth, (user) => {
    toggleEditMode(!!user);
    syncMenu();
});

// --- أحداث الأزرار (Events) ---

// 1. فتح نافذة الدخول
document.getElementById('login-trigger').onclick = () => document.getElementById('login-modal').classList.remove('hidden');
document.getElementById('close-modal').onclick = () => document.getElementById('login-modal').classList.add('hidden');

// 2. تسجيل الدخول
document.getElementById('login-btn').onclick = () => {
    const email = document.getElementById('admin-email').value;
    const pass = document.getElementById('admin-pass').value;
    signInWithEmailAndPassword(auth, email, pass)
        .then(() => document.getElementById('login-modal').classList.add('hidden'))
        .catch(err => alert("خطأ في البيانات!"));
};

// 3. حفظ التعديلات
document.getElementById('save-btn').onclick = async () => {
    const categories = ['coffee', 'hot-drinks', 'cold-drinks', 'desserts'];
    for (const cat of categories) {
        const section = document.getElementById(cat);
        const cards = section.querySelectorAll('.menu-card');
        const items = Array.from(cards).map(card => ({
            name: card.querySelector('.item-name').innerText,
            desc: card.querySelector('.item-desc').innerText,
            price: card.querySelector('.price').innerText
        }));
        await setDoc(doc(db, "menu", cat), { items });
    }
    alert("تم حفظ المنيو بنجاح!");
};

// 4. خيارات الحساب (فتح وإغلاق)
document.getElementById('account-settings-btn').onclick = () => document.getElementById('settings-modal').classList.remove('hidden');
document.getElementById('close-settings').onclick = () => document.getElementById('settings-modal').classList.add('hidden');

// 5. تحديث الإيميل والباسورد فعلياً
document.getElementById('update-auth-btn').onclick = async () => {
    const user = auth.currentUser;
    const newEmail = document.getElementById('new-email').value;
    const newPass = document.getElementById('new-pass').value;

    try {
        if (newEmail) await updateEmail(user, newEmail);
        if (newPass) await updatePassword(user, newPass);
        
        alert("تم التحديث! سجل دخولك الآن بالبيانات الجديدة.");
        signOut(auth).then(() => window.location.reload());
    } catch (error) {
        if (error.code === 'auth/requires-recent-login') {
            alert("للأمان: اخرج وادخل تاني وحاول تغير البيانات فوراً.");
        } else {
            alert("خطأ: " + error.message);
        }
    }
};

// 6. تسجيل الخروج
document.getElementById('logout-btn').onclick = () => signOut(auth).then(() => window.location.reload());

// 7. إضافة صنف جديد
document.querySelectorAll('.add-item-btn').forEach(btn => {
    btn.onclick = (e) => {
        const container = e.target.closest('section').querySelector('.items-container');
        const div = document.createElement('div');
        div.className = 'menu-card';
        div.innerHTML = `
            <div class="card-info">
                <h3 class="item-name" contenteditable="true">صنف جديد</h3>
                <p class="item-desc" contenteditable="true">الوصف هنا</p>
            </div>
            <div class="card-price">
                <span class="price" contenteditable="true">00</span>
                <span class="currency">سعر</span>
            </div>
        `;
        container.appendChild(div);
    };
});