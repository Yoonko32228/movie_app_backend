import express from "express";
import Database from "better-sqlite3";
import cors from "cors";
const db = new Database("cinema.db");
const app = express();
const PORT = 4000;
app.use(express.json());
app.use(cors());
app.get("/", (req, res) => {
  res.send("gg");
});
app.get("/movies/:id/tickets", (req, res) => {
  const id = Number(req.params.id);
  const movie = id;
  if (!movie) {
    return res.status(404).json({ message: "Kino oldosngui" });
  }
  const tickets = db
    .prepare(
      `SELECT tickets.customer, movies.title,tickets.id
    FROM tickets
    JOIN movies ON  movies.id= tickets.movie_id
    WHERE movie_id = ?`,
    )
    .all(id);
  if (tickets.length === 0) {
    return res.status(404).json({ message: "Ticket bhgui bna" });
  }
  res.status(201).json(tickets);
});

const findMovie = (id) => {
  const findMovieStmt = db.prepare("SELECT * FROM movies WHERE id = ?");
  return findMovieStmt.get(id);
};

const buyTicket = db.transaction((id, customer) => {
  db.prepare("UPDATE movies SET seats = seats - 1 WHERE id = ?").run(id);
  const insert = db.prepare(
    "INSERT INTO tickets (movie_id, customer) VALUES (?,?)",
  );
  const result = insert.run(id, customer);
  return result.lastInsertRowid;
});

app.get("/movies", (req, res) => {
  const movies = db.prepare(`SELECT * FROM movies`).all();
  res.status(200).json(movies);
});
app.get("/movies/:id", (req, res) => {
  const id = req.params.id;
  const movie = findMovie(id);
  if (!movie) return res.status(404).json({ errormessage: "Kino oldsongui" });
  return res.status(200).json(movie);
});
const deleteTicket = db.transaction((id) => {
  const ticket = db.prepare("SELECT * FROM tickets WHERE id = ?").get(id);
  if (!ticket) return null;

  db.prepare("DELETE FROM tickets WHERE id = ?").run(id);
  db.prepare("UPDATE movies SET seats = seats + 1 WHERE id = ?").run(
    ticket.movie_id,
  );

  return ticket;
});
app.get("/tickets", (req, res) => {
  const { customer } = req.query;

  if (customer) {
    const tickets = db
      .prepare(
        `SELECT tickets.id, tickets.customer, movies.title
         FROM tickets
         JOIN movies ON tickets.movie_id = movies.id
         WHERE tickets.customer = ?`,
      )
      .all(customer);

    if (tickets.length === 0) {
      return res
        .status(404)
        .json({ error: "Энэ хэрэглэгч дээр ticket олдсонгүй." });
    }
    return res.status(200).json(tickets);
  }

  const tickets = db
    .prepare(
      `SELECT tickets.id, tickets.customer, movies.title
       FROM tickets
       JOIN movies ON tickets.movie_id = movies.id`,
    )
    .all();

  return res.status(200).json(tickets);
});

app.post("/movies/:id/tickets", (req, res) => {
  const id = Number(req.params.id);
  const movie = findMovie(id);
  const { customer } = req.body;
  if (!movie) {
    return res.status(404).json({ error: "Кино олдсонгүй" });
  }
  if (!customer) {
    return res.status(404).json({ error: "Нэрээ бичнэ үү!!" });
  }
  if (movie.seats === 0) {
    return res.status(404).json({ error: "Суудал дуусан байна." });
  }
  const ticketId = buyTicket(id, customer);
  res.status(201).json({ id: ticketId, customer, title: movie.title });
});

app.delete("/tickets/:id", (req, res) => {
  const id = Number(req.params.id);
  const ticket = deleteTicket(id);

  if (!ticket) {
    return res.status(404).json({ error: "Тасалбар олдсонгүй" });
  }

  res.status(200).json(ticket);
});
app.listen(PORT, (error) => {
  if (error) throw error;
  console.log(`http://localhost:${PORT}`);
});
