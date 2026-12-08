import {
  PrismaClient,
  UserRole,
  UserStatus,
  Difficulty,
  QuestionType,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('123456', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@gmail.com' },
    update: {},
    create: {
      email: 'admin@gmail.com',
      passwordHash,
      fullName: 'Quản trị viên Hệ thống',
      role: UserRole.admin,
      status: UserStatus.active,
    },
  });

  const teacher = await prisma.user.upsert({
    where: { email: 'teacher@gmail.com' },
    update: {},
    create: {
      email: 'teacher@gmail.com',
      passwordHash,
      fullName: 'TS. Nguyễn Văn Hùng',
      role: UserRole.teacher,
      status: UserStatus.active,
    },
  });

  const student1 = await prisma.user.upsert({
    where: { email: 'sv1@gmail.com' },
    update: {},
    create: {
      email: 'sv1@gmail.com',
      passwordHash,
      fullName: 'Trần Thị Mai',
      studentCode: '20235001',
      role: UserRole.student,
      status: UserStatus.active,
    },
  });

  const student2 = await prisma.user.upsert({
    where: { email: 'sv2@gmail.com' },
    update: {},
    create: {
      email: 'sv2@gmail.com',
      passwordHash,
      fullName: 'Lê Hoàng Nam',
      studentCode: '20235002',
      role: UserRole.student,
      status: UserStatus.active,
    },
  });

  let questions = await prisma.question.findMany({
    where: { ownerId: teacher.id },
    orderBy: { id: 'asc' },
  });

  if (questions.length < 3) {
    const q1 =
      questions[0] ??
      (await prisma.question.create({
        data: {
          ownerId: teacher.id,
          content:
            'Phương thức nào của đối tượng Response trong Fetch API dùng để đọc dữ liệu trả về dưới dạng JSON?',
          type: QuestionType.single,
          difficulty: Difficulty.easy,
          explanation:
            'response.json() trả về một Promise phân giải thành đối tượng JavaScript từ chuỗi JSON.',
          tags: {
            connectOrCreate: [
              { where: { name: 'Web API' }, create: { name: 'Web API' } },
            ],
          },
          options: {
            create: [
              { content: 'response.json()', isCorrect: true, orderIndex: 0 },
              {
                content: 'response.parseJSON()',
                isCorrect: false,
                orderIndex: 1,
              },
              {
                content: 'JSON.parse(response)',
                isCorrect: false,
                orderIndex: 2,
              },
              {
                content: 'response.toObject()',
                isCorrect: false,
                orderIndex: 3,
              },
            ],
          },
        },
      }));

    const q2 = await prisma.question.create({
      data: {
        ownerId: teacher.id,
        content:
          'Mã trạng thái HTTP nào biểu thị client chưa được xác thực (thiếu hoặc sai JWT token)?',
        type: QuestionType.single,
        difficulty: Difficulty.easy,
        explanation:
          '401 Unauthorized dùng khi thiếu thông tin xác thực hoặc token không hợp lệ.',
        tags: {
          connectOrCreate: [
            { where: { name: 'HTTP' }, create: { name: 'HTTP' } },
          ],
        },
        options: {
          create: [
            { content: '401 Unauthorized', isCorrect: true, orderIndex: 0 },
            { content: '403 Forbidden', isCorrect: false, orderIndex: 1 },
            { content: '404 Not Found', isCorrect: false, orderIndex: 2 },
            { content: '500 Internal Server Error', isCorrect: false, orderIndex: 3 },
          ],
        },
      },
    });

    const q3 = await prisma.question.create({
      data: {
        ownerId: teacher.id,
        content:
          'Những phương thức HTTP nào sau đây thường được sử dụng trong thiết kế RESTful API để thay đổi dữ liệu trên server? (Chọn nhiều đáp án)',
        type: QuestionType.multiple,
        difficulty: Difficulty.medium,
        explanation:
          'POST, PUT và DELETE là các phương thức dùng để tạo mới, cập nhật và xóa tài nguyên.',
        tags: {
          connectOrCreate: [
            { where: { name: 'REST' }, create: { name: 'REST' } },
          ],
        },
        options: {
          create: [
            { content: 'POST', isCorrect: true, orderIndex: 0 },
            { content: 'PUT', isCorrect: true, orderIndex: 1 },
            { content: 'GET', isCorrect: false, orderIndex: 2 },
            { content: 'DELETE', isCorrect: true, orderIndex: 3 },
          ],
        },
      },
    });

    questions = [q1, q2, q3];
  }

  let sampleExam = await prisma.exam.findFirst({
    where: { ownerId: teacher.id, title: 'Đề kiểm tra mẫu – Công nghệ Web' },
  });

  if (!sampleExam) {
    sampleExam = await prisma.exam.create({
      data: {
        ownerId: teacher.id,
        title: 'Đề kiểm tra mẫu – Công nghệ Web',
        description: 'Đề thi mẫu gồm 3 câu (2 single, 1 multiple) dùng để test phòng thi PIN.',
        totalPoints: 10,
        questions: {
          create: [
            { questionId: questions[0].id, orderIndex: 0, points: 3 },
            { questionId: questions[1].id, orderIndex: 1, points: 3 },
            { questionId: questions[2].id, orderIndex: 2, points: 4 },
          ],
        },
      },
    });
  }

  console.log('Seeded users (mật khẩu mặc định: 123456):', {
    admin: admin.email,
    teacher: teacher.email,
    students: [student1.email, student2.email],
    sampleExamId: sampleExam.id,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
