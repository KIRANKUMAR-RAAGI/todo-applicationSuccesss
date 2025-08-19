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

const statusArray = ['TO DO', 'IN PROGRESS', 'DONE']
const priorityArray = ['HIGH', 'MEDIUM', 'LOW']
const categoryArray = ['WORK', 'HOME', 'LEARNING']

const formatedDate = dateString => {
  try {
    const parsed = parse(dateString, 'yyyy-MM-dd', new Date())
    if (!isValid(parsed)) {
      return null
    } else {
      return format(parsed, 'yyyy-MM-dd')
    }
  } catch {
    return null
  }
}

const convertReqObjectToResponseObject = dbObject => {
  return {
    todoId: dbObject.id,
    todo: dbObject.todo,
    category: dbObject.category,
    priority: dbObject.priority,
    status: dbObject.status,
    dueDate: dbObject.due_date,
  }
}
const hasStatusProperty = reqObject => {
  return reqObject.status !== undefined
}

const hasPriorityProperty = reqObject => {
  return reqObject.priority !== undefined
}

const hasStatusAndPriorityProperty = reqObject => {
  return reqObject.status !== undefined && reqObject.priority !== undefined
}

const hasCategoryProperty = reqObject => {
  return reqObject.category !== undefined
}

const hasCategoryAndStatusProperty = reqObject => {
  return reqObject.category !== undefined && reqObject.status !== undefined
}

const hasCategoryAndPriorityProperty = reqObject => {
  return reqObject.category !== undefined && reqObject.priority !== undefined
}

//API 1

app.get('/todos/', async (request, response) => {
  const {search_q = '', category, priority, status} = request.query

  switch (true) {
    case hasCategoryAndPriorityProperty(request.query):
      if (categoryArray.includes(category)) {
        if (priorityArray.includes(priority)) {
          getTodoQuery = `
                      SELECT 
                            * 
                      FROM 
                          todo 
                      WHERE
                          todo LIKE '%${search_q}%' AND
                          priority = '${priority}' AND
                          category = '${category}'`
          const data = await database.all(getTodoQuery)
          response.send(
            data.map(each => convertReqObjectToResponseObject(each)),
          )
        } else {
          response.status(400)
          response.send('Invalid Todo Priority')
        }
      } else {
        response.status(400)
        response.send('Invalid Todo Category')
      }
      break
    case hasStatusAndPriorityProperty(request.query):
      if (statusArray.includes(status)) {
        if (priorityArray.includes(priority)) {
          getTodoQuery = `
                    SELECT 
                          * 
                    FROM 
                        todo 
                    WHERE
                        todo LIKE '%${search_q}%' AND
                        status = '${status}' AND
                        priority = '${priority}'`
          const data = await database.all(getTodoQuery)
          response.send(
            data.map(each => convertReqObjectToResponseObject(each)),
          )
        } else {
          response.status(400)
          response.send('Invalid Todo Priority')
        }
      } else {
        response.status(400)
        response.send('Invalid Todo Status')
      }

      break
    case hasCategoryAndStatusProperty(request.query):
      if (categoryArray.includes(category)) {
        if (statusArray.includes(status)) {
          getTodoQuery = `
                      SELECT 
                            * 
                      FROM 
                          todo 
                      WHERE
                          todo LIKE '%${search_q}%' AND
                          status = '${status}' AND
                          category = '${category}'`
          const data = await database.all(getTodoQuery)
          response.send(
            data.map(each => convertReqObjectToResponseObject(each)),
          )
        } else {
          response.status(400)
          response.send('Invalid Todo Status')
        }
      } else {
        response.status(400)
        response.send('Invalid Todo Category')
      }
      break

    case hasCategoryProperty(request.query):
      if (categoryArray.includes(category)) {
        getTodoQuery = `
                      SELECT 
                            * 
                      FROM 
                          todo 
                      WHERE
                          todo LIKE '%${search_q}%' AND
                          category = '${category}'`
        const data = await database.all(getTodoQuery)
        response.send(data.map(each => convertReqObjectToResponseObject(each)))
      } else {
        response.status(400)
        response.send('Invalid Todo Category')
      }
      break

    case hasPriorityProperty(request.query):
      if (priorityArray.includes(priority)) {
        getTodoQuery = `
                    SELECT 
                          * 
                    FROM 
                        todo 
                    WHERE
                        todo LIKE '%${search_q}%' AND
                        priority = '${priority}'`

        const data = await database.all(getTodoQuery)

        response.send(data.map(each => convertReqObjectToResponseObject(each)))
      } else {
        response.status(400)
        response.send('Invalid Todo Priority')
      }

      break
    case hasStatusProperty(request.query):
      if (statusArray.includes(status)) {
        getTodoQuery = `
                    SELECT 
                          * 
                    FROM 
                        todo 
                    WHERE
                        todo LIKE '%${search_q}%' AND
                        status = '${status}'`
        const data = await database.all(getTodoQuery)

        response.send(data.map(each => convertReqObjectToResponseObject(each)))
      } else {
        response.status(400)
        response.send('Invalid Todo Status')
      }

      break

    default:
      getTodoQuery = `
                      SELECT 
                            * 
                      FROM 
                          todo 
                      WHERE
                          todo LIKE '%${search_q}%'`
      const data = await database.all(getTodoQuery)
      response.send(data.map(each => convertReqObjectToResponseObject(each)))
  }
})

//API 2
app.get('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const getToDOQuery = `
  SELECT * FROM todo WHERE id = ${todoId}
  `
  const toDoData = await database.get(getToDOQuery)
  response.send(convertReqObjectToResponseObject(toDoData))
})

//API 3
app.get('/agenda/', async (request, response) => {
  const {date} = request.query
  const formattedDate = formatedDate(date)

  if (!formattedDate) {
    response.status(400)
    response.send('Invalid Due Date')
  } else {
    const getTodoQuery = `SELECT * FROM todo WHERE due_date = '${formattedDate}'`
    const data = await database.all(getTodoQuery)
    response.send(data.map(each => convertReqObjectToResponseObject(each)))
  }
})

//API 4
app.post('/todos/', async (request, response) => {
  const {id, todo, priority, status, category, dueDate} = request.body
  const formattedDate = formatedDate(dueDate)

  switch (true) {
    case !statusArray.includes(status):
      response.status(400)
      response.send('Invalid Todo Status')
      break
    case !priorityArray.includes(priority):
      response.status(400)
      response.send('Invalid Todo Priority')
      break
    case !categoryArray.includes(category):
      response.status(400)
      response.send('Invalid Todo Category')
      break

    case !formattedDate:
      response.status(400)
      response.send('Invalid Due Date')
      break
    default:
      const addToDoDataQuery = `
              INSERT INTO todo(id, todo, priority, status, category, due_date)
              VALUES(${id},'${todo}','${priority}','${status}','${category}','${formattedDate}')`
      await database.run(addToDoDataQuery)
      response.send('Todo Successfully Added')
  }
})

//API 5
app.put('/todos/:todoId/', async (request, response) => {
  const requestBody = request.body
  const {todoId} = request.params
  let updatedColumn = ''
  const formattedDate = formatedDate(requestBody.dueDate)

  if (requestBody.todo) {
    updatedColumn = 'Todo'
  } else if (requestBody.status) {
    if (!statusArray.includes(requestBody.status)) {
      response.status(400)
      response.send('Invalid Todo Status')
      return
    }
    updatedColumn = 'Status'
  } else if (requestBody.priority) {
    if (!priorityArray.includes(requestBody.priority)) {
      response.status(400)
      response.send('Invalid Todo Priority')
      return
    }
    updatedColumn = 'Priority'
  } else if (requestBody.category) {
    if (!categoryArray.includes(requestBody.category)) {
      response.status(400)
      response.send('Invalid Todo Category')
      return
    }
    updatedColumn = 'Category'
  } else if (requestBody.dueDate) {
    if (!formattedDate) {
      response.status(400)
      response.send('Invalid Due Date')
      return
    }
    updatedColumn = 'Due Date'
  }

  const previousDataQuery = `SELECT * FROM todo WHERE id = ${todoId}`
  const previousData = await database.get(previousDataQuery)

  const {
    todo = previousData.todo,
    status = previousData.status,
    priority = previousData.priority,
    category = previousData.category,
    dueDate = previousData.dueDate,
  } = {...previousData, ...request.body}

  const updateToDoQuery = `
  UPDATE 
    todo 
  SET 
    todo = '${todo}',
    status = '${status}',
    priority = '${priority}',
    category = '${category}',
    due_date = '${dueDate}'
  WHERE 
    id = ${todoId}
  `
  await database.run(updateToDoQuery)
  response.send(`${updatedColumn} Updated`)
})

//API 6
app.delete('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params

  const removeToDoQuery = `
  DELETE FROM
    todo 
  WHERE 
    id = ${todoId}
  `
  await database.run(removeToDoQuery)
  response.send('Todo Deleted')
})

module.exports = app
