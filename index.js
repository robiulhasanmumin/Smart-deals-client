const express = require('express');
const cors = require('cors');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const app = express()
require("dotenv").config()
const port = process.env.PORT || 3000
const admin = require("firebase-admin");

const serviceAccount = require("./smart-deals-firebase-admin-token.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});


app.use(cors())
app.use(express.json())


const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.5tck6.mongodb.net/?appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});


app.get("/",(req,res)=>{
  res.send("Smart server running")
})
const varifyFireBaseToken=async (req,res,next)=>{
  //  const authorization = req.headers.authorization;
  //  if(!authorization){
  //   return res.status(401).send({message :"Unatorize access"})
  //  }
  //  const token = authorization.split(" ")[1]
  //  if(!token){
  //   return res.status(401).send({message :"Unatorize access"})
  //  }
  // //  varify token
  // try{
  //  const decoded = await admin.auth().verifyIdToken(token)
  //  console.log("Decoded data", decoded);
  //  req.token_email = decoded.email
  //   next()
  // }
  // catch{
  //   return res.status(401).send({message:"Unatorize access"})
  // }
  const authorization = req.headers.authorization;
  if(!authorization){
    return res.status(401).send({message:"Unauthorize access"})
  }
  const token = authorization.split(" ")[1]
  if(!token){
    return res.status(401).send({message:"Unauthorize access"})
  }

  // varify
  try{
   const decoded = await admin.auth().verifyIdToken(token)
   console.log("After decoded", decoded);
   req.token_email = decoded.email
   next()
  }
  catch{
    return res.status(401).send({message:"Unauthorize access"})
  }

}


async function run() {
  try {
    await client.connect();

   const db = client.db("smart_db")
   const productCollection = db.collection('products')
   const bidsCollection = db.collection('bids')
   const userCollection = db.collection("users")

  //  USERS
   app.post("/users",async(req,res)=>{
    const newUser = req.body;
    const email = req.body.email
    const query = {email: email}
    const existingUser = await userCollection.find(query)
    if(existingUser){
      res.send({message : "User already exits. do not need to insert again."})
    }
    else{

      const result = await userCollection.insertOne(newUser)
      res.send(result)
    }
   })

  //  PRODUCTS 
   app.get('/products', async(req,res)=>{
    // const projectField = {title:1}
    // const cursor = productCollection.find().sort({price_min : -1}).skip(2).limit(3).project(projectField);
    console.log(req.query);
    const email = req.query.email;
    const query = {}
    if(email){
      query.email = email
    }
    const cursor = productCollection.find(query)
    const result = await cursor.toArray()
    res.send(result)
   })

   app.get("/latest-products", async(req,res)=>{
    const cursor = productCollection.find().sort({created_at : -1}).limit(6)
    const result = await cursor.toArray()
    res.send(result)
   })

   app.get("/products/:id", async(req,res)=>{
    const id = req.params.id
    const query = {_id: new ObjectId(id)}
    const result = await productCollection.findOne(query)
    res.send(result)
   })
   
   app.post('/products', varifyFireBaseToken, async(req,res)=>{
    console.log("header in post", req.headers);
    const newProduct = req.body;
    const result = await productCollection.insertOne(newProduct)
    res.send(result)
   })

   app.patch("/products/:id", async(req,res)=>{
    const id = req.params.id
    const updatedProduct = req.body
    const query = {_id : new ObjectId(id)}
    const update = {
      $set:{
        name: updatedProduct.name,
        price:updatedProduct.price
      }
    }
    const result = await productCollection.updateOne(query, update)
    res.send(result)
   })

   app.delete("/products/:id",async (req,res)=>{
    const id = req.params.id
    const query = {_id: new ObjectId(id)}
    const result = await productCollection.deleteOne(query)
    res.send(result)
   })

  //  bids related
  app.get("/bids",varifyFireBaseToken, async(req,res)=>{
    const email = req.query.email
    const query = {}
    if(email){
      query.buyer_email = email;
      if(email !== req.token_email){
        return res.status(403).send({message: "forbidden token"})
      }
    }
    const cursor = bidsCollection.find(query)
    const result = await cursor.toArray()
    res.send(result)
  })

  app.post("/bids",async(req,res)=>{
    const newBid = req.body
    const result = await bidsCollection.insertOne(newBid)
    res.send(result)
  })

  app.get("/products/bids/:productId", async(req,res)=>{
    const productId = req.params.productId
    const query = {product:productId}
    const cursor = bidsCollection.find(query).sort({bid_price:-1})
    const result = await cursor.toArray()
    res.send(result)
  })

  app.get("/bids", async(req,res)=>{
    const query = {}
    if(query.email){
      query.buyer_email = email;
    }
    const cursor = bidsCollection.find(query)
    const result = await cursor.toArray()
    res.send(result)
  })

  app.delete("/bids/:id",async(req,res)=>{
    const id = req.params.id;
    const query = {_id: new ObjectId(id)}
    const result = await bidsCollection.deleteOne(query)
    res.send(result)
  })

    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");


  } finally {
    // await client.close();
  }
}
run().catch(console.dir);

app.listen(port,()=>{
  console.log(`Smart server is running on port : ${port}`);
})


// client.connect()
// .then(()=>{
//   app.listen(port,()=>{
//   console.log(`Smart server is running on port : ${port}`);
// })

// })
// .catch(console.dir)