const express = require('express')

const {format, isValid, parse} = require('date-fns')

const path = require('path')

const {open} = require('sqlite')
const sqlite3 = require('sqlite3')

const app = express()
app.use(express.json())

const dbpath = path.join(__dirname, 'todoApplication.db')
let database

const initializeDBServer = async () => {
  try {
    database = await open({
      filename: dbpath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server is Running at http://localhost:3000/')
    })
  } catch (error) {
    console.log(`DB Error:${error.message}`)
    process.exit(1)
  }
}
initializeDBServer()

const validateDate = dateString => {
  try {
    const parsed = parse(dateString, 'yyyy-MM-dd', new Date())
    return isValid(parsed) ? format(parsed, 'yyyy-MM-dd') : null
  } catch {
    return null
  }
}

const checkRequestsQueries = (request, response, next) => {
  const {search_q, category, priority, status, date} = request.query
  const {todoId} = request.params

  if (category !== undefined) {
    const categoryArray = ['WORK', 'HOME', 'LEARNING']
    if (!categoryArray.includes(category)) {
      response.status(400).send('Invalid Todo Category')
      return
    }
    request.category = category
  }

  if (priority !== undefined) {
    const priorityArray = ['HIGH', 'MEDIUM', 'LOW']
    if (!priorityArray.includes(priority)) {
      response.status(400).send('Invalid Todo Priority')
      return
    }
    request.priority = priority
  }

  if (status !== undefined) {
    const statusArray = ['TO DO', 'IN PROGRESS', 'DONE']
    if (!statusArray.includes(status)) {
      response.status(400).send('Invalid Todo Status')
      return
    }
    request.status = status
  }

  if (date !== undefined) {
    const formattedDate = validateDate(date)
    if (formattedDate) {
      request.date = formattedDate
    } else {
      return response.status(400).send('Invalid Due Date')
    }
  }

  request.todoId = todoId
  request.search_q = search_q

  next()
}

//
// 🔹 Middleware for Body Validations
//
const checkRequestsBody = (request, response, next) => {
  const {id, todo, category, priority, status, dueDate} = request.body
  const {todoId} = request.params

  if (category !== undefined) {
    const categoryArray = ['WORK', 'HOME', 'LEARNING']
    if (!categoryArray.includes(category)) {
      response.status(400).send('Invalid Todo Category')
      return
    }
    request.category = category
  }

  if (priority !== undefined) {
    const priorityArray = ['HIGH', 'MEDIUM', 'LOW']
    if (!priorityArray.includes(priority)) {
      response.status(400).send('Invalid Todo Priority')
      return
    }
    request.priority = priority
  }

  if (status !== undefined) {
    const statusArray = ['TO DO', 'IN PROGRESS', 'DONE']
    if (!statusArray.includes(status)) {
      response.status(400).send('Invalid Todo Status')
      return
    }
    request.status = status
  }

  if (dueDate !== undefined) {
    const formattedDate = validateDate(dueDate)
    if (formattedDate) {
      request.dueDate = formattedDate
    } else {
      return response.status(400).send('Invalid Due Date')
    }
  }

  request.todo = todo
  request.id = id
  request.todoId = todoId

  next()
}

//
// 🔹 API 1 - Get Todos
//
app.get('/todos/', checkRequestsQueries, async (request, response) => {
  const {status = '', search_q = '', priority = '', category = ''} = request
  const getTodosQuery = `
    SELECT 
      id,
      todo,
      priority,
      status,
      category,
      due_date AS dueDate 
    FROM 
      todo
    WHERE 
      todo LIKE '%${search_q}%'
      AND priority LIKE '%${priority}%' 
      AND status LIKE '%${status}%' 
      AND category LIKE '%${category}%';`

  const todosArray = await database.all(getTodosQuery)
  response.send(todosArray)
})

//
// 🔹 API 2 - Get Single Todo
//
app.get('/todos/:todoId/', checkRequestsQueries, async (request, response) => {
  const {todoId} = request
  const getTodoQuery = `
    SELECT 
      id,
      todo,
      priority,
      status,
      category,
      due_date AS dueDate
    FROM 
      todo            
    WHERE 
      id = ${todoId};`
  const todo = await database.get(getTodoQuery)
  response.send(todo)
})

//
// 🔹 API 3 - Get Agenda
//
app.get('/agenda/', checkRequestsQueries, async (request, response) => {
  const {date} = request
  const selectDueDateQuery = `
    SELECT
      id,
      todo,
      priority,
      status,
      category,
      due_date AS dueDate
    FROM 
      todo
    WHERE 
      due_date = '${date}';`

  const todosArray = await database.all(selectDueDateQuery)
  response.send(todosArray)
})

//
// 🔹 API 4 - Add Todo
//
app.post('/todos/', checkRequestsBody, async (request, response) => {
  const {id, todo, category, priority, status, dueDate} = request
  const addTodoQuery = `
    INSERT INTO 
      todo (id, todo, priority, status, category, due_date)
    VALUES (?, ?, ?, ?, ?, ?);`
  await database.run(addTodoQuery, [
    id,
    todo,
    priority,
    status,
    category,
    dueDate,
  ])
  response.send('Todo Successfully Added')
})

//
// 🔹 API 5 - Update Todo
//
app.put('/todos/:todoId/', checkRequestsBody, async (request, response) => {
  const {todoId} = request
  const {priority, todo, status, category, dueDate} = request

  if (status !== undefined) {
    await database.run(`UPDATE todo SET status = ? WHERE id = ?;`, [
      status,
      todoId,
    ])
    response.send('Status Updated')
  } else if (priority !== undefined) {
    await database.run(`UPDATE todo SET priority = ? WHERE id = ?;`, [
      priority,
      todoId,
    ])
    response.send('Priority Updated')
  } else if (todo !== undefined) {
    await database.run(`UPDATE todo SET todo = ? WHERE id = ?;`, [todo, todoId])
    response.send('Todo Updated')
  } else if (category !== undefined) {
    await database.run(`UPDATE todo SET category = ? WHERE id = ?;`, [
      category,
      todoId,
    ])
    response.send('Category Updated')
  } else if (dueDate !== undefined) {
    await database.run(`UPDATE todo SET due_date = ? WHERE id = ?;`, [
      dueDate,
      todoId,
    ])
    response.send('Due Date Updated')
  }
})

//
// 🔹 API 6 - Delete Todo
//
app.delete('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  await database.run(`DELETE FROM todo WHERE id = ?;`, [todoId])
  response.send('Todo Deleted')
})

//
// 🔹 Export app instance
//
module.exports = app
