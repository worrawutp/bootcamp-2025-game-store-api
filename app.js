const express = require('express');
const app = express();
const port = 3000;

// Middlewares
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  return next()
})
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Routing
app.get('/', (req, res) => {
  res.send('Hello from Express!');
});

app.get('/games', (req, res) => {
  const db = connectDb()
  db.all("SELECT * FROM games", (err, games) => {
    res.send(games)
  })
})

app.post('/games', (req, res) => {
  const db = connectDb()
  const gameInput = req.body

  if (isGameAlreadyExist(gameInput)) {
    return res.status(422).json({
      message: 'Validation failed',
      errors: `Game [${gameInput.title}] has already existed`
    });
  }

  const values = Object.values(req.body)
  const sql = sqlInsertGame()
  db.run(sql, values, function(err) {
    if (err) {
      return console.error(err.message);
    }

    let lastID = this.lastID
    db.get("SELECT * FROM games WHERE id=?", [lastID], (err, row) => {
      if (err) {
        return console.error(err.message);
      }
      res.send(row)
    })
  })
})

app.delete('/games/:id', (req, res) => {
  const db = connectDb()
  const gameId = req.params.id
  db.get("SELECT * FROM games WHERE id=?", [gameId], (err, row) => {
    if (err) {
      return console.error(err.message);
    }

    if (row != undefined) {
      const sql = "DELETE FROM games WHERE id=?"
      db.run(sql, [gameId], function(err) {
        if (err) {
          return console.error(err.message);
        }
        res.send({id: gameId, message: `Success`})
      })
    } else {
      res.status(404).send({error: `Game is not found!`})
    }
  })
})

app.patch('/games/:id', (req, res) => {
  const db = connectDb()
  let gameInfo = req.body
  let gameId = req.params.id

  db.get("SELECT * FROM games WHERE id=?", [gameId], (err, row) => {
    if (err) {
      res.status(422).send({error: `Something wrong during update game!`})
    }

    if (row != undefined) {
      const sql = `UPDATE games
SET title = '${gameInfo.title}', category = '${gameInfo.category}', base_price = ${gameInfo.base_price}, discount_percent = ${gameInfo.discount_percent}, first_run = '${gameInfo.first_run}'
WHERE id = ?
RETURNING *;
`
      db.run(sql, [gameId], function(err) {
        if (err) {
          return console.error(err.message);
        }
        res.send({id: gameId, ...gameInfo})
      })
    } else {
      res.status(404).send({error: `Game is not found!`})
    }
  })
})


// Helper functions
function connectDb() {
  const sqlite3 = require('sqlite3').verbose()
  const db = new sqlite3.Database('./db/game_store.db', (err) => {
    if(err) {
      alert("cannot connect to database!")
    } else {
      console.log("database is connected")
    }
  })
  return db
}

function sqlInsertGame() {
  return `INSERT INTO games (title, category, base_price, discount_percent, first_run) VALUES (?, ?, ?, ?, ?)`
}

function baseData() {
  return [
    {"title": "Tacoma", "category": "base", "base_price": 276, "discount_percent": 0, "first_run": "yes"},
    {"title": "SILENT HILL 2", "category": "base", "base_price": 2147, "discount_percent": 0, "first_run": "no"},
    {"title": "Super Miaoyin", "category": "base", "base_price": 40, "discount_percent": 0, "first_run": "Yes"}
  ]
}

function seedData() {
  const db = connectDb()
  db.get(`SELECT COUNT(*) AS count FROM games`, (_, row) => {
    if (row.count === 0) {
      console.log("seeding data...") 
      baseData().forEach(data => {
        let values = Object.values(data)
        console.log(values)
        db.run("INSERT INTO games (title, category, base_price, discount_percent, first_run) VALUES (?, ?, ?, ?, ?)", values)
      })
    } else {
      console.log(`Start with game data : ${row.count} records`)
    }
  })

  db.close();
}

function isGameAlreadyExist(gameInput) {
  return false
}

app.listen(port, () => {
  console.log(`Express.js app listening at http://localhost:${port}`);
  seedData()
});
