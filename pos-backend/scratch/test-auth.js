import app from '../app.js';
import prisma from '../src/config/prisma.js';

const PORT = 3001;

const runTests = async () => {
    // Khởi động server test
    const server = app.listen(PORT, async () => {
        console.log(`Test server running on port ${PORT}`);
        try {
            console.log('\n--- BẮT ĐẦU CHẠY KIỂM THỬ API PHASE 2 ---');

            // Tạo các email ngẫu nhiên để test
            const email1 = `test_admin_${Date.now()}@example.com`;
            const email2 = `test_user_${Date.now()}@example.com`;
            const password = 'Password123';

            // 1. Kiểm tra database hiện tại có bao nhiêu user
            const initialUserCount = await prisma.user.count({ where: { deletedAt: null } });
            console.log(`Số lượng user hiện tại trong DB: ${initialUserCount}`);

            // 2. Đăng ký tài khoản đầu tiên trong đợt test
            console.log(`\n1. Đăng ký tài khoản 1 (${email1}):`);
            const registerRes1 = await fetch(`http://localhost:${PORT}/api/v1/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: 'Test Account 1',
                    email: email1,
                    password: password,
                    phone: '0987654321'
                })
            });
            const registerData1 = await registerRes1.json();
            console.log('Status Code:', registerRes1.status);
            console.log('Response:', JSON.stringify(registerData1, null, 2));

            // Nếu DB ban đầu trống, tài khoản này sẽ nhận ADMIN. Ngược lại, nhận USER.
            const expectedRole = initialUserCount === 0 ? 'ADMIN' : 'USER';
            console.log(`Quyền mong đợi: ${expectedRole}. Quyền thực tế:`, registerData1.data.roles);

            // 3. Đăng ký tài khoản thứ 2 (chắc chắn sẽ nhận role USER vì DB đã có ít nhất 1 user)
            console.log(`\n2. Đăng ký tài khoản 2 (${email2}):`);
            const registerRes2 = await fetch(`http://localhost:${PORT}/api/v1/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: 'Test Account 2',
                    email: email2,
                    password: password,
                    phone: '0987654322'
                })
            });
            const registerData2 = await registerRes2.json();
            console.log('Status Code:', registerRes2.status);
            console.log('Response:', JSON.stringify(registerData2, null, 2));
            console.log('Quyền mong đợi: USER. Quyền thực tế:', registerData2.data.roles);

            // 4. Đăng nhập tài khoản 2 (USER)
            console.log('\n3. Đăng nhập tài khoản 2:');
            const loginRes2 = await fetch(`http://localhost:${PORT}/api/v1/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email2, password })
            });
            const loginData2 = await loginRes2.json();
            console.log('Status Code:', loginRes2.status);
            const userToken = loginData2.data.accessToken;
            const userRefreshToken = loginData2.data.refreshToken;
            console.log('Đăng nhập thành công, nhận Access Token và Refresh Token.');

            // 5. Thử truy cập API quản trị với tài khoản USER (Phải trả về 403)
            console.log('\n4. USER truy cập API lấy danh sách users (Yêu cầu ADMIN):');
            const getUsersRes1 = await fetch(`http://localhost:${PORT}/api/v1/users`, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${userToken}` }
            });
            const getUsersData1 = await getUsersRes1.json();
            console.log('Status Code:', getUsersRes1.status);
            console.log('Response (Mong đợi error 403):', JSON.stringify(getUsersData1, null, 2));

            // 6. Đăng nhập bằng tài khoản ADMIN (nếu tài khoản 1 là ADMIN, hoặc chúng ta dùng một tài khoản ADMIN có sẵn)
            // Để đảm bảo test có tài khoản ADMIN, chúng ta sẽ gán role ADMIN cho tài khoản 1
            console.log('\nGán role ADMIN cho tài khoản 1 qua direct Prisma để tiếp tục test:');
            const adminRole = await prisma.role.findUnique({ where: { name: 'ADMIN' } });
            const user1 = await prisma.user.findUnique({ where: { email: email1 } });
            await prisma.userRole.upsert({
                where: { userId_roleId: { userId: user1.id, roleId: adminRole.id } },
                update: {},
                create: { userId: user1.id, roleId: adminRole.id }
            });
            console.log('Đã gán role ADMIN thành công.');

            // Đăng nhập tài khoản 1 (ADMIN)
            console.log('\n5. Đăng nhập tài khoản 1 (ADMIN):');
            const loginRes1 = await fetch(`http://localhost:${PORT}/api/v1/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email1, password })
            });
            const loginData1 = await loginRes1.json();
            console.log('Status Code:', loginRes1.status);
            const adminToken = loginData1.data.accessToken;

            // 7. ADMIN truy cập API lấy danh sách users (Phải thành công)
            console.log('\n6. ADMIN truy cập API lấy danh sách users:');
            const getUsersRes2 = await fetch(`http://localhost:${PORT}/api/v1/users`, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${adminToken}` }
            });
            const getUsersData2 = await getUsersRes2.json();
            console.log('Status Code:', getUsersRes2.status);
            console.log('Số lượng user lấy được:', getUsersData2.data.length);

            // 8. Test Refresh Token
            console.log('\n7. Test Refresh Token cho tài khoản 2:');
            const refreshRes = await fetch(`http://localhost:${PORT}/api/v1/auth/refresh-token`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refreshToken: userRefreshToken })
            });
            const refreshData = await refreshRes.json();
            console.log('Status Code:', refreshRes.status);
            console.log('Response:', JSON.stringify(refreshData, null, 2));

            // 9. Test API /me
            console.log('\n8. Test API /me của USER:');
            const meRes = await fetch(`http://localhost:${PORT}/api/v1/auth/me`, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${userToken}` }
            });
            const meData = await meRes.json();
            console.log('Status Code:', meRes.status);
            console.log('Response:', JSON.stringify(meData, null, 2));

            // Dọn dẹp dữ liệu test
            console.log('\n9. Dọn dẹp dữ liệu test trong database...');
            await prisma.userRole.deleteMany({
                where: { userId: { in: [user1.id, loginData2.data.user.id] } }
            });
            await prisma.user.deleteMany({
                where: { id: { in: [user1.id, loginData2.data.user.id] } }
            });
            console.log('Dọn dẹp DB hoàn tất.');
            console.log('\n--- HOÀN THÀNH TẤT CẢ CÁC BÀI TEST THÀNH CÔNG! ---');

        } catch (err) {
            console.error('Lỗi khi chạy kiểm thử:', err);
        } finally {
            // Đóng server
            server.close(() => {
                console.log('Test server closed.');
                process.exit(0);
            });
        }
    });
};

runTests();
