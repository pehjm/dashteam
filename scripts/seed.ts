import 'dotenv/config'
import { db } from '../src/lib/db'
import { auth } from '../src/lib/auth'

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL
  const password = process.env.ADMIN_PASSWORD
  const name = process.env.ADMIN_NAME ?? 'Administrador'

  if (!email || !password) {
    console.warn('ADMIN_EMAIL ou ADMIN_PASSWORD não definidos — pulando criação do admin.')
    return
  }

  const existing = await db.user.findUnique({ where: { email } })
  if (existing) {
    // User exists — ensure role is admin in case a previous run failed between
    // signUpEmail and db.user.update.
    try {
      await db.user.update({ where: { email }, data: { role: 'admin' } })
      console.log(`Role admin garantida para usuário existente: ${email}`)
    } catch (err) {
      console.error(
        `Falha ao atualizar role do usuário existente ${email}. ` +
          'Corrija manualmente: UPDATE "User" SET role = \'admin\' WHERE email = \'' + email + '\';',
        err,
      )
    }
    return
  }

  try {
    await auth.api.signUpEmail({
      body: { email, password, name },
    })
  } catch (err) {
    throw new Error(`Falha ao criar usuário admin (${email}): ${err}`)
  }

  // Elevar para role admin
  try {
    await db.user.update({
      where: { email },
      data: { role: 'admin' },
    })
  } catch (err) {
    console.error(
      `Usuário criado mas falha ao elevar role para admin (${email}). ` +
        'Corrija manualmente: UPDATE "User" SET role = \'admin\' WHERE email = \'' + email + '\';',
      err,
    )
    throw err
  }

  console.log(`Usuário admin criado: ${email}`)
}

async function seed() {
  // Time principal
  const team = await db.team.upsert({
    where: { slug: 'squad-alpha' },
    update: {},
    create: {
      slug: 'squad-alpha',
      name: 'Squad Alpha',
      description: 'Time de backend e integrações',
      color: '#a855f7',
      chatPlatform: 'discord',
      status: 'approved',
    },
  })

  console.log(`Time criado: ${team.name} (id: ${team.id})`)

  // Membros
  await db.member.deleteMany({ where: { teamId: team.id } })
  await db.member.createMany({
    data: [
      {
        teamId: team.id,
        name: 'Pedro Henrique',
        role: 'Tech Lead',
        chatPlatform: 'discord',
        chatUrl: 'https://discord.com',
      },
      {
        teamId: team.id,
        name: 'Ana Souza',
        role: 'Backend Dev',
        chatPlatform: 'slack',
        chatUrl: 'https://slack.com',
      },
      {
        teamId: team.id,
        name: 'Rafael Mendes',
        role: 'DevOps',
        chatPlatform: 'discord',
        chatUrl: 'https://discord.com',
      },
    ],
  })
  console.log('Membros criados: 3')

  // Sistemas
  await db.system.deleteMany({ where: { teamId: team.id } })
  await db.system.createMany({
    data: [
      {
        teamId: team.id,
        name: 'Portal Admin',
        hmlUrl: 'https://hml.portal.interno',
        prodUrl: 'https://portal.interno',
      },
      {
        teamId: team.id,
        name: 'API de Integrações',
        hmlUrl: 'https://hml-api.interno',
        prodUrl: '',
      },
    ],
  })
  console.log('Sistemas criados: 2')

  console.log('\nSeed concluído!')
  console.log(`Acesse: http://localhost:3000/times/squad-alpha`)
}

async function main() {
  await seedAdmin()
  await seed()
}

main()
  .catch(console.error)
  .finally(() => db.$disconnect())
