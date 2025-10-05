import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const main = async () => {
  const task1 = await prisma.task.create({
    data: {
      title: 'タスク1',
      description: '1番目のタスク',
      completed: false,
    },
  })

  const task2 = await prisma.task.create({
    data: {
      title: 'タスク2',
      description: '2番目のタスク',
      completed: false,
    },
  })

  const task3 = await prisma.task.create({
    data: {
      title: 'タスク3',
      description: '3番目のタスク',
      completed: false,
    },
  })

  const task4 = await prisma.task.create({
    data: {
      title: 'タスク4',
      description: '4番目のタスク',
      completed: false,
    },
  })

  const task5 = await prisma.task.create({
    data: {
      title: 'タスク5',
      description: '5番目のタスク',
      completed: false,
    },
  })

  const task6 = await prisma.task.create({
    data: {
      title: 'タスク6',
      description: '6番目のタスク',
      completed: false,
    },
  })

  const task7 = await prisma.task.create({
    data: {
      title: 'タスク7',
      description: '7番目のタスク',
      completed: false,
    },
  })

  const task8 = await prisma.task.create({
    data: {
      title: 'タスク8',
      description: '8番目のタスク',
      completed: false,
    },
  })

  const task9 = await prisma.task.create({
    data: {
      title: 'タスク9',
      description: '9番目のタスク',
      completed: false,
    },
  })

  const task10 = await prisma.task.create({
    data: {
      title: 'タスク10',
      description: '10番目のタスク',
      completed: false,
    },
  })

  console.log('Created 10 tasks:', { task1, task2, task3, task4, task5, task6, task7, task8, task9, task10 })
}

const runSeed = async () => {
  try {
    await main()
  } catch (e) {
    console.error('Error seeding database:', e)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

runSeed()