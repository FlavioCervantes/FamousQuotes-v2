//AUTHOR: FLAVIO CERVANTES
// Date: 12/2/2025
// Refer to admin_readme.txt for purpose of this app.

// import web server framework and mysql2/promise
import express from 'express';
import mysql from 'mysql2/promise';

// create an Express application
const app = express();

//set view engine to ejs
app.set('view engine', 'ejs');
//set public folder for static assets
app.use(express.static('public'));
//for Express to get values using POST method
app.use(express.urlencoded({ extended: true }));

//setting up database connection pool (https://mysql.jawsdb.com)
const pool = mysql.createPool({
    host: "bmsyhziszmhf61g1.cbetxkdyhwsb.us-east-1.rds.amazonaws.com",
    user: "h6gfya1sib5f8udv",
    password: "pcmnq22ah2w55t4e",
    database: "qna9nvmvha4yflgf",
    connectionLimit: 10,
    waitForConnections: true
});

//routes

// Default ROOT Route
app.get('/', async (req, res) => {
    try {
        // Get authors and categories for dropdowns
        let sqlAuthors = `SELECT authorId, firstName, lastName 
        FROM q_authors
        ORDER BY lastName`;
        // Ensure distinct categories
        let sqlCategories = `SELECT DISTINCT category 
        FROM q_quotes
        ORDER BY category`;

        // Execute queries in parallel

        // author query execution
        const [authors] = await pool.query(sqlAuthors);
        // Catgories query execution
        const [categories] = await pool.query(sqlCategories);

        // Render the index view with authors and categories
        res.render("index", { "authors": authors, "categories": categories });
        // Catch any errors
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});
//  User inputs a keyword to search for quotes
app.get('/searchByKeyword', async (req, res) => {
    try {
        // Get the keyword from the query parameters
        let keyword = req.query.keyword;
        console.log("User keyword:", keyword);
        // SQL query to search for *QUOTES* containing the keyword
        let sql = `SELECT authorId, firstName, lastName, quote 
        FROM q_quotes
        NATURAL JOIN q_authors
        WHERE  quote LIKE ?`;

        // user-provided keyword as parameter with %wildcards% for partial matching
        let sqlParams = [`%${keyword}%`];

        const [rows] = await pool.query(sql, sqlParams);
        res.render("results", { "quotes": rows });
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});


// Search by author

app.get('/searchByAuthor', async (req, res) => {
    try {
        // Get the authorId from the query parameters
        let userAuthorId = req.query.authorId;
        console.log("User author ID:", userAuthorId);
        // SQL query to search for quotes by the specified author
        let sql = `SELECT authorId, firstName, lastName, quote 
        FROM q_quotes
        NATURAL JOIN q_authors
        WHERE  authorId = ?`;

        // user-provided authorId as parameter 
        let sqlParams = [userAuthorId];

        const [rows] = await pool.query(sql, sqlParams);
        // render results view with retrieved quotes
        res.render("results", { "quotes": rows });
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});

// Search by category

app.get('/searchByCategory', async (req, res) => {
    try {
        // Get the category from the query parameters
        let userCategoryId = req.query.category;
        console.log("User category:", userCategoryId);
        // SQL query to search for quotes by the specified category
        let sql = `SELECT authorId, firstName, lastName, quote 
        FROM q_quotes
        NATURAL JOIN q_authors
        WHERE  category = ?`;
        // user-provided category as parameter
        let sqlParams = [userCategoryId];
        // execute the query and get the results
        const [rows] = await pool.query(sql, sqlParams);
        res.render("results", { "quotes": rows });
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});

// Search by Likes

app.get('/searchByLikes', async (req, res) => {
    try {
        // Since their is a min and MAX range, we need to get both values from the query parameters
        let minLikes = req.query.minLikes || 0;
        let maxLikes = req.query.maxLikes || 999;
        console.log("Likes range:", minLikes, "-", maxLikes);
        // SQL query to search for quotes within the specified likes range
        let sql = `SELECT authorId, firstName, lastName, quote, likes
        FROM q_quotes
        NATURAL JOIN q_authors
        WHERE  likes BETWEEN ? AND ?
        ORDER BY likes DESC`;

        // user-provided minLikes ||  maxLikes as parameters
        let sqlParams = [minLikes, maxLikes];
        // execute the query and get the results
        const [rows] = await pool.query(sql, sqlParams);
        // render results view with retrieved quotes
        res.render("results", { "quotes": rows });
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});




//dbTest
app.get("/dbTest", async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT CURDATE()");
        res.send(rows);
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});



// Retrieves all authors based on authorID
try {
    app.get('/api/author/:id', async (req, res) => {
        let authorId = req.params.id;
        // Select *any* author based on authorId
        let sql = `SELECT *
            FROM q_authors
            WHERE authorId = ?`;
        let [rows] = await pool.query(sql, [authorId]);
        res.send(rows)
    });
} catch (err) {
    console.error("Database error:", err);
    res.status(500).send("Database error");
}

// X==================== ADMIN ROUTES ====================X

// ROOT Admin Home Page - Takes you back to Admin Panel 
app.get('/admin', (req, res) => {
    res.render('admin');
});

// X================== AUTHOR ADMIN ROUTES ================X
// For each page, we will create routes to list, add, edit, and delete authors

// List all authors - Manage Authors with Elevated Privileges
app.get('/admin/authors', async (req, res) => {
    try {
        let sql = `SELECT * FROM q_authors ORDER BY lastName, firstName`;
        const [authors] = await pool.query(sql);
        res.render('authorsAdmin', { authors });
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});

// Show add author form
app.get('/admin/authors/add', (req, res) => {
    res.render('addAuthor');
});

// Add new author (POST)
app.post('/admin/authors/add', async (req, res) => {
    try {
        const { firstName, lastName, dob, dod, sex, profession, country, portrait, biography } = req.body;

        // Insert new author into the database - Values can be NULL if not provided as they aren't mandatory.

        let sql = `INSERT INTO q_authors (firstName, lastName, dob, dod, sex, profession, country, portrait, biography) 
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

        // Prepare parameters, using null for optional fields if not provided
        const params = [
            firstName,
            lastName,
            dob || null,
            dod || null,
            sex || null,
            profession || null,
            country || null,
            portrait || null,
            biography || null
        ];

        // redirect to authors admin page after insertion
        await pool.query(sql, params);
        res.redirect('/admin/authors');
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});

// Show edit author form based on the authorId (:id)
app.get('/admin/authors/edit/:id', async (req, res) => {
    try {
        let authorId = req.params.id;
        // Get the author details to pre-fill the edit form
        // based on the authorId
        let sql = `SELECT * FROM q_authors WHERE authorId = ?`;
        const [rows] = await pool.query(sql, [authorId]);
        // if no author found, send 404
        if (rows.length == null) {
            res.status(404).send("Author not found");
            return;
        }

        res.render('editAuthor', { author: rows[0] });
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});

// Update author -> POST
app.post('/admin/authors/edit/:id', async (req, res) => {
    try {
        // Get authorId from URL parameters
        let authorId = req.params.id;

        // Get updated author details from the request body
        const { firstName, lastName, dob, dod, sex, profession, country, portrait, biography } = req.body;
        // 
        let sql = `UPDATE q_authors 
                   SET firstName = ?,
                    lastName = ?, 
                    dob = ?, 
                    dod = ?,
                     sex = ?, 
                       profession = ?,
                        country = ?, 
                        portrait = ?,
                         biography = ?
                   WHERE authorId = ?`;
// Prepare parameters, using null for optional fields if not provided 
        const params = [
            firstName,
            lastName,
            dob || null,
            dod || null,
            sex || null,
            profession || null,
            country || null,
            portrait || null,
            biography || null,
            authorId
        ];
// Execute the update query and redirect to authors admin page
        await pool.query(sql, params);
        res.redirect('/admin/authors');
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});

// Delete author --> POST 

app.post('/admin/authors/delete/:id', async (req, res) => {
    try {
        let authorId = req.params.id;
        let sql = `DELETE FROM q_authors WHERE authorId = ?`;
        await pool.query(sql, [authorId]);
        res.redirect('/admin/authors');
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});

// ==================== QUOTE ADMIN ROUTES ====================
// This GETS the quotes, add, edit, and delete quotes

app.get('/admin/quotes', async (req, res) => {
    try {
        // select all quotes with author details
        // from the quotes table and authors table
        // then order by quoteId descending
        let sql = `SELECT q.quoteId, q.quote, q.authorId,
         q.category, q.likes, a.firstName, a.lastName
                   FROM q_quotes q
                   NATURAL JOIN q_authors a
                   ORDER BY q.quoteId DESC`;
                   // execute the query and render the quotesAdmin view
        const [quotes] = await pool.query(sql);
        res.render('quotesAdmin', { quotes });
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});

// Show add quote form <-- GET
app.get('/admin/quotes/add', async (req, res) => {
    try {
        // Get authors for dropdown menu - ordered by lastName, firstName for easier navigation
        let sqlAuthors = `SELECT authorId, firstName, lastName FROM q_authors ORDER BY lastName, firstName`;
        // Get categories for dropdown menu - ensure distinct categories and not null for cleaner display. 
        let sqlCategories = `SELECT DISTINCT category FROM q_quotes WHERE category IS NOT NULL ORDER BY category`;
// Execute both queries in parallel
// this will provide the necessary data to populate the dropdowns in the add quote form
        const [authors] = await pool.query(sqlAuthors);
        const [categories] = await pool.query(sqlCategories);

// Render the addQuote view with authors and categories
        res.render('addQuote', { authors, categories });
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});

// Add new quote  -> POST
app.post('/admin/quotes/add', async (req, res) => {
    try {
        // Get quote details from the request body
        const { quote, authorId, category, likes } = req.body;

        // POST the new quote into the database - category can be NULL if not provided
        let sql = `INSERT INTO q_quotes (quote, authorId, category, likes) 
                   VALUES (?, ?, ?, ?)`;
// Prepare parameters, using null for category if not provided
        const params = [
            quote,
            authorId,
            category || null,
            likes || 0
        ];
// Execute the insertion query and redirect to quotes admin page
        await pool.query(sql, params);
        res.redirect('/admin/quotes');
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});

// Show edit quote form based on quoteId (:id)  <-- GET
app.get('/admin/quotes/edit/:id', async (req, res) => {
    try {
        let quoteId = req.params.id;

        // Get the quote from quotes table based on quoteId
        let sqlQuote = `SELECT * FROM q_quotes WHERE quoteId = ?`;
        // Get authors for dropdown
        let sqlAuthors = `SELECT authorId, firstName, lastName FROM q_authors ORDER BY lastName, firstName`;
        // Get categories for dropdown
        let sqlCategories = `SELECT DISTINCT category FROM q_quotes WHERE category IS NOT NULL ORDER BY category`;
// get the quote, authors, and categories
// quote rows is in an array since it is text input
        const [quoteRows] = await pool.query(sqlQuote, [quoteId]);
        const [authors] = await pool.query(sqlAuthors);
        const [categories] = await pool.query(sqlCategories);

        if (quoteRows.length === 0) {
            res.status(404).send("Quote not found");
            return;
        }
// Render the editQuote view with quote, authors, and categories
        res.render('editQuote', { quote: quoteRows[0], authors, categories });
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});

// Now that we have the edit form, we need to update the quote --> POST
// this writes the updated quote back to the database
app.post('/admin/quotes/edit/:id', async (req, res) => {
    try {
        // Get quoteId from URL parameters
        let quoteId = req.params.id;

        // Get updated quote details from the request body
        const { quote, authorId, category, likes } = req.body;

        // Update the quote in the database
        let sql = `UPDATE q_quotes 
                   SET quote = ?, authorId = ?, category = ?, likes = ?
                   WHERE quoteId = ?`;
// Prepare parameters, using null for category if not provided
        const params = [
            quote,
            authorId,
            category || null,
            likes || 0,
            quoteId
        ];
// Execute the update query and redirect to quotes admin page
        await pool.query(sql, params);
        res.redirect('/admin/quotes');
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});

// Delete quote --> POST
// Since quotes are being deleted based on quoteId, we need to capture that from the URL parameters
app.post('/admin/quotes/delete/:id', async (req, res) => {
    try {
        let quoteId = req.params.id;

        // Delete the quote from the database based on quoteId
        let sql = `DELETE FROM q_quotes WHERE quoteId = ?`;
        // Execute the deletion query and redirect to quotes admin page
        await pool.query(sql, [quoteId]);
        res.redirect('/admin/quotes');
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});


//start server - At this point of the application, all routes have been defined
// This included the home page, search functionalities, and admin panel for managing authors and quotes
// Each one of these routes interacts with the MySQL database to perform CRUD operations as needed depending on user actions.

app.listen(3000, () => {
    console.log("Express server running")
})