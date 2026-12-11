const mongoose = require('mongoose');
const env = require('../config/env');
const User = require('../models/User');
const Subject = require('../models/Subject');
const Note = require('../models/Note');
const DocumentChunk = require('../models/DocumentChunk');
const { chunkPages } = require('../services/notes/chunker.service');
const { indexNoteChunks } = require('../services/rag/vectorStore.service');
const { delCache } = require('../services/redis/redis.service');

const SAMPLE_SUBJECTS = [
  {
    name: 'Operating Systems',
    description: 'CPU scheduling, deadlocks, virtual memory, and paging concepts.',
    color: '#7c3aed',
    notes: [
      {
        title: 'CPU Scheduling & Deadlocks',
        originalFileName: 'OS_CPU_Scheduling_Deadlocks.txt',
        pages: [
          {
            pageNumber: 1,
            text: [
              'CPU Scheduling determines which process in the ready queue gets allocated to the CPU.',
              '1. First-Come, First-Served (FCFS): Non-preemptive scheduling where processes execute in order of arrival. Simple to implement using a FIFO queue, but suffers from the Convoy Effect where short processes wait behind a long CPU-bound process.',
              '2. Shortest Job First (SJF): Selects the process with the smallest next CPU burst. Provably optimal for minimizing average waiting time, but can cause starvation for long processes and requires predicting burst length.',
              '3. Round Robin (RR): Preemptive scheduling designed for time-sharing systems. Each process receives a fixed time quantum q. If q is too large, RR degrades to FCFS; if q is too small, context-switch overhead dominates.',
              '4. Priority Scheduling: Associates a priority with each process. Starvation (indefinite blocking) is solved using Aging, which gradually increases the priority of waiting processes.',
            ].join('\n\n'),
          },
          {
            pageNumber: 2,
            text: [
              'Deadlocks occur when a set of blocked processes each holds a resource and waits to acquire a resource held by another process in the set.',
              'Coffman Four Necessary Conditions for Deadlock:',
              '1. Mutual Exclusion: At least one resource must be held in a non-sharable mode.',
              '2. Hold and Wait: A process holds at least one resource while waiting for additional resources.',
              '3. No Preemption: Resources cannot be forcibly taken away; they must be released voluntarily.',
              '4. Circular Wait: A closed chain of processes exists where each process waits for a resource held by the next.',
              'Deadlock Avoidance uses the Banker\'s Algorithm to ensure the system never enters an unsafe state by checking resource allocation requests against maximum declared needs.',
            ].join('\n\n'),
          },
        ],
      },
      {
        title: 'Virtual Memory & Paging',
        originalFileName: 'OS_Virtual_Memory_Paging.txt',
        pages: [
          {
            pageNumber: 1,
            text: [
              'Virtual memory separates logical memory perceived by a user from physical memory (RAM), allowing execution of processes that are not completely in memory.',
              'Paging divides physical memory into fixed-size frames and logical memory into same-sized pages, eliminating external fragmentation.',
              'The Translation Lookaside Buffer (TLB) is a fast hardware associative cache that stores recent virtual-to-physical page translations to speed up address translation.',
              'A Page Fault occurs when a process accesses a page marked invalid (not currently in RAM). The OS traps to handle the fault, loads the page from disk, and updates the page table.',
            ].join('\n\n'),
          },
          {
            pageNumber: 2,
            text: [
              'Page Replacement Algorithms decide which frame to evict when RAM is full:',
              '- FIFO (First-In, First-Out): Replaces the oldest page. Simple, but suffers from Belady\'s Anomaly, where increasing the number of frames can increase page faults.',
              '- Optimal (OPT): Replaces the page that will not be used for the longest time in the future. Impossible in practice, used as a benchmark.',
              '- Least Recently Used (LRU): Replaces the page that has not been used for the longest period. Does not suffer from Belady\'s Anomaly (stack algorithm).',
              'Thrashing occurs when a system spends more time paging (swapping pages between RAM and disk) than executing instructions, causing CPU utilization to drop sharply. Working Set Model prevents thrashing by allocating enough frames for a process\'s active locality.',
            ].join('\n\n'),
          },
        ],
      },
    ],
  },
  {
    name: 'Database Management Systems',
    description: 'Normalization, functional dependencies, ACID transactions, and B+ tree indexing.',
    color: '#1e3a8a',
    notes: [
      {
        title: 'Normalization & Functional Dependencies',
        originalFileName: 'DBMS_Normalization.txt',
        pages: [
          {
            pageNumber: 1,
            text: [
              'Normalization is the process of organizing relational database tables to minimize data redundancy and prevent insertion, update, and deletion anomalies.',
              'First Normal Form (1NF): Every attribute holds only atomic (indivisible) values; no repeating groups or multi-valued attributes.',
              'Second Normal Form (2NF): Must be in 1NF and have no partial dependency, meaning every non-prime attribute must be fully functionally dependent on the entire candidate key (relevant when candidate keys are composite).',
              'Third Normal Form (3NF): Must be in 2NF and have no transitive dependency (a non-prime attribute determining another non-prime attribute). Formally, for every functional dependency X -> Y, either X is a superkey or Y is a prime attribute.',
              'Boyce-Codd Normal Form (BCNF): Stricter than 3NF. For every non-trivial functional dependency X -> Y, X must be a superkey. BCNF guarantees zero redundancy from functional dependencies, though some decompositions may not be dependency-preserving.',
            ].join('\n\n'),
          },
        ],
      },
      {
        title: 'ACID Transactions & B+ Tree Indexing',
        originalFileName: 'DBMS_Transactions_Indexing.txt',
        pages: [
          {
            pageNumber: 1,
            text: [
              'A database transaction is a logical unit of work that must satisfy the ACID properties:',
              '- Atomicity: All operations succeed or none take effect (all-or-nothing), ensured by the Transaction Manager via undo/redo logs.',
              '- Consistency: A transaction transforms the database from one valid state to another, preserving integrity constraints.',
              '- Isolation: Concurrent transactions execute without interfering with each other, controlled via Two-Phase Locking (2PL) or MVCC.',
              '- Durability: Once a transaction commits, its changes persist even across system crashes.',
            ].join('\n\n'),
          },
          {
            pageNumber: 2,
            text: [
              'Indexing accelerates data retrieval operations at the cost of additional writes and storage.',
              'B+ Tree Index: A balanced multi-way search tree widely used in relational databases. Internal nodes store only routing keys and child pointers, allowing a high fan-out and shallow tree height. All actual data pointers (or records) reside in the leaf nodes, which are linked sequentially for fast range queries.',
              'Clustered Index determines the physical order of data in a table (at most one per table), whereas a Non-Clustered Index stores a separate sorted structure with pointers to table rows.',
            ].join('\n\n'),
          },
        ],
      },
    ],
  },
];

const seedForUser = async (user) => {
  console.log(`\nSeeding built-in study notes for ${user.name} (${user.email})...`);

  for (const subjData of SAMPLE_SUBJECTS) {
    let subject = await Subject.findOne({ userId: user._id, name: subjData.name });
    if (!subject) {
      subject = await Subject.create({
        userId: user._id,
        name: subjData.name,
        description: subjData.description,
        color: subjData.color,
      });
      console.log(`  + Created subject: ${subject.name}`);
    } else {
      console.log(`  = Subject exists: ${subject.name}`);
    }

    for (const noteData of subjData.notes) {
      const existingNote = await Note.findOne({
        userId: user._id,
        subjectId: subject._id,
        title: noteData.title,
      });

      if (existingNote) {
        console.log(`    = Note exists: ${noteData.title}`);
        continue;
      }

      const fullText = noteData.pages.map((p) => p.text).join('\n\n');
      const chunks = chunkPages(noteData.pages, { chunkSize: 1000, overlap: 200 });

      const note = await Note.create({
        userId: user._id,
        subjectId: subject._id,
        title: noteData.title,
        originalFileName: noteData.originalFileName,
        fileType: 'txt',
        fileSizeBytes: Buffer.byteLength(fullText, 'utf8'),
        extractedText: fullText,
        pages: noteData.pages,
        pageCount: noteData.pages.length,
        chunkCount: chunks.length,
        processingStatus: 'ready',
      });

      const chunkDocs = chunks.map((c) => ({
        userId: user._id,
        subjectId: subject._id,
        noteId: note._id,
        chunkIndex: c.chunkIndex,
        pageNumber: c.pageNumber,
        text: c.text,
        vectorId: `${user._id}_${note._id}_${c.chunkIndex}`,
      }));

      if (chunkDocs.length > 0) {
        await DocumentChunk.insertMany(chunkDocs);
      }

      let indexed = false;
      try {
        indexed = await indexNoteChunks({
          userId: String(user._id),
          subjectId: String(subject._id),
          noteId: String(note._id),
          noteTitle: note.title,
          chunks: chunkDocs,
        });
      } catch (err) {
        console.warn(`    ! Vector indexing skipped/deferred for ${note.title}: ${err.message}`);
      }

      note.vectorIndexed = Boolean(indexed);
      await note.save();
      console.log(
        `    + Seeded note: "${note.title}" (${note.pageCount} pages, ${note.chunkCount} chunks, vectorIndexed=${note.vectorIndexed})`
      );
    }
  }

  await delCache(`dashboard:${user._id}`);
};

const run = async () => {
  await mongoose.connect(env.mongodbUri);
  const users = await User.find();
  if (users.length === 0) {
    console.log('No users found. Register an account in the app first, then run npm run seed.');
    await mongoose.disconnect();
    return;
  }

  for (const user of users) {
    await seedForUser(user);
  }

  await mongoose.disconnect();
  console.log('\nDone seeding built-in study notes!');
  process.exit(0);
};

run().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
