const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const express = require("express");
const cors = require("cors");
const admin = require("firebase-admin");
require('dotenv').config()
const serviceAccount = require("./serviceKey.json");
const app = express();
const port = 5000;
app.use(cors());
app.use(express.json());

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const uri =
  `mongodb+srv://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@first-backend.5ob3yor.mongodb.net/?appName=first-backend`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

const verifyToken = async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return res
      .status(401)
      .send({ message: "unauthorized access. Token not found" });
  }
  const token = authorization.split(" ")[1];

  try {
    await admin.auth().verifyIdToken(token);

    next();
  } catch (error) {
    res.status(401).send({ message: "unauthorized access" });
  }
};

async function run() {
  try {
    // await client.connect();

    const db = client.db("model-db");
    const modelCollection = db.collection("models");
    const downloadCollection = db.collection("downloads");

    app.get("/models", async (req, res) => {
      const result = await modelCollection.find().toArray();
      res.send(result);
    });

    app.post("/models", async (req, res) => {
      const data = req.body;
      // console.log(data);
      const result = await modelCollection.insertOne(data);
      res.send({
        success: true,
        result,
      });
    });

    //  (res, req, next) => {
    //       console.log('I am from verifyToken...')
    //       next();
    //     },

    app.get("/models/:id", async (req, res) => {
      const { id } = req.params;
      console.log(id);
      const result = await modelCollection.findOne({ _id: new ObjectId(id) });
      res.send({
        success: true,
        result,
      });
    });

    app.put("/models/:id", async (req, res) => {
      const { id } = req.params;
      const data = req.body;
      // console.log(id, body);
      const objectId = new ObjectId(id);
      const filter = { _id: objectId };
      const update = {
        $set: data,
      };
      const result = await modelCollection.updateOne(filter, update);
      res.send({
        success: true,
        result,
      });
    });

    app.delete("/models/:id", async (req, res) => {
      const { id } = req.params;
      // const objectId = new ObjectId(id);
      // const filter = { _id: objectId };
      const result = await modelCollection.deleteOne({ _id: new ObjectId(id) });
      res.send({
        success: true,
        result,
      });
    });

    app.get("/latest-models", async (req, res) => {
      const result = await modelCollection
        .find()
        .sort({ created_at: "desc" })
        .limit(6)
        .toArray();
      console.log(result);
      res.send(result);
    });

    app.get("/my-models", verifyToken, async (req, res) => {
      const email = req.query.email;
      const result = await modelCollection
        .find({ created_by: email })
        .toArray();
      res.send(result);
    });

    app.post("/downloads/:id", async (req, res) => {
      const data = req.body;
      // if (data._id) delete data._id;
      const id = req.params.id;
      const result = await downloadCollection.insertOne(data);
      const filter = { _id: new ObjectId(id) };
      const update = {
        $inc: {
          downloads: 1,
        },
      };
      const downloadCounted = await modelCollection.updateOne(filter, update);
      res.send({ result, downloadCounted });
    });

    app.get("/my-downloads", verifyToken, async (req, res) => {
      const email = req.query.email;
      const result = await downloadCollection
        .find({ downloaded_by: email })
        .toArray();
      res.send(result);
    });

    app.get('/search', async(req, res) => {
      const search_text = req.query.search;
      const result = await modelCollection.find({name: {$regex: search_text, $options: 'i'}}).toArray()
      res.send(result)
    })

    // await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Site is running well");
});

app.get("/hello", (req, res) => {
  res.send("How are you");
});

app.listen(port, () => {
  console.log(`My site is running on port: ${port}`);
});
