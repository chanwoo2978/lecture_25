import express from 'express';
import session from 'express-session';
import bcryptjs from 'bcryptjs';
import db from './db.js';

const app = express();
const port = 3000;

app.use(express.urlencoded({extended: false}));
app.use(session({
  secret: "rendomly_generated_string_here", // userd to generate a unique ID for each session
  resave: false, // do not re-save session variables if variables did not change
  saveUninitialized: false // do not create session varibales for all visitors. we will create them ourselves
}))

app.set('view engine', 'ejs');
app.set('views', 'views');

app.get('/', (req, res) => {
  res.render('home');
});

app.get('/profile', (req, res) => {
  // console.log(req.session.user)

  if (req.session && req.session.user) {
    res.render('profile', {
      user: req.session.user
    });
  } else {
    res.redirect('/login')
  }


});

app.get('/logout', (req, res) => {
  
  req.session.destroy(() => {
    res.render('logout');
  })
  
});

app.get('/login', (req, res) => {
  res.render('loginForm');
});

app.post('/login', async (req, res) => {
  try {

    const {username, password} = req.body

    if (!username || !password) {
      res.render('loginForm', {
        error: "Enter your username and password."
      })
      return
    }

    const sql = `
      SELECT *
      FROM users
      WHERE username = $1;
    `
    const userInputs = [username]
    const results = await db.query(sql, userInputs)

    if (results.rows.length == 0) {
      res.render('loginForm', {
        error: "Invalid username."
      })
      return
    }

    // console.log(results.rows[0])

    const isPassCorrect = await bcryptjs.compare(password, results.rows[0].password)

    // console.log(isPassCorrect)

    if (!isPassCorrect) {
      res.render("loginForm", {
        error: "Invalid password."
      })
      return
    }

    req.session.variableName = 'variableValue'
    req.session.user = results.rows[0]

    // res.render('loginForm');
    res.redirect('/')

  } catch (error) {
    console.log(error);
    res.send('Server Error');
  }
});

app.get('/register', (req, res) => {
  res.render('registerForm');
});

app.post('/register', async (req, res) => {
  try {

    const {
      username, email, password
    } = req.body

    if (!username || !email || !password) {
      res.render('registerConfirm', {
        error: "One or more required fields are missing."
      })
      return
    }

    const sqlRegistered = `
      SELECT *
      FROM users
      WHERE username = $1
        OR email = $2;
    `
    const registeredUserInputs = [
      username, email
    ]

    const resultsRegistered = await db.query(sqlRegistered, registeredUserInputs)

    // console.log(resultsRegistered.rowCount)

    if (resultsRegistered.rowCount > 0) {
      res.render('registerConfirm', {
        error: "Username of email already registered."
      })
      return
    }

    const sql = `
      INSERT INTO users
       (username, email, password)
      VALUES 
      ($1, $2, $3);
    `

    const hashedPass = await bcryptjs.hash(password, 10)

    const userInputs = [
      username, email, hashedPass
    ]

    const results = await db.query(sql, userInputs)

    res.render('registerConfirm', {
      username
    });

  } catch (error) {
    console.log(error);
    res.send('Server Error');
  }
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});