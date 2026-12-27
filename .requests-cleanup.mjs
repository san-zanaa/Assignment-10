import { MongoClient } from 'mongodb'
const client=new MongoClient(process.env.MONGODB_URL,{serverSelectionTimeoutMS:5000})
try {
  const databases=await client.db().admin().listDatabases({nameOnly:true,filter:{name:{$regex:'^ecocycle_requests_test_[a-f0-9]{12}$'}}})
  for(const {name} of databases.databases){
    const db=client.db(name)
    const marker=await db.collection('categories').findOne({_id:'test-paper',name:'Paper fixture'},{projection:{_id:1}})
    const owner=await db.collection('collectionRequests').findOne({requestNumber:'REQ-PRIVATE','pickup.address':'Private other owner'},{projection:{_id:1}})
    console.log(name,'verified isolated fixtures',Boolean(marker&&owner))
    if(process.argv[2]===name&&marker&&owner){await db.dropDatabase();console.log('Removed verified isolated test database')}
  }
} catch(error){console.log('Cleanup check failed:',error.name);process.exitCode=1}
finally{await client.close()}
