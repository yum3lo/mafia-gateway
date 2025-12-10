import crypto from 'crypto';

class ConsistentHash {
  constructor(nodes, replicas = 100) {
    this.replicas = replicas; // virtual nodes per physical node
    this.ring = new Map();    // the hash ring: Hash -> Node
    this.keys = [];           // sorted array of Hash keys

    nodes.forEach(node => this.addNode(node));
  }

  addNode(node) {
    for (let i = 0; i < this.replicas; i++) {
      // virtual node name like "redis_1:0", "redis_1:1"
      const vNodeKey = `${node}:${i}`;
      const hash = this.cryptoHash(vNodeKey);
      
      this.ring.set(hash, node);
      this.keys.push(hash);
    }
    // sorting keys to create the "Ring" structure
    this.keys.sort((a, b) => {
      if (a > b) return 1;
      if (a < b) return -1;
      return 0;
    });
  }

  removeNode(node) {
    for (let i = 0; i < this.replicas; i++) {
      const vNodeKey = `${node}:${i}`;
      const hash = this.cryptoHash(vNodeKey);
      this.ring.delete(hash);
      const index = this.keys.indexOf(hash);
      if (index > -1) {
        this.keys.splice(index, 1);
      }
    }
  }

  // which node owns a specific key
  getNode(key) {
    if (this.ring.size === 0) return null;

    const hash = this.cryptoHash(key);
    
    // finding the first point on the ring >= hash -> like moving clockwise on the circle
    for (const keyHash of this.keys) {
      if (hash <= keyHash) {
        return this.ring.get(keyHash);
      }
    }

    // if we reach the end, wrapping around to the first node (Circle)
    return this.ring.get(this.keys[0]);
  }

  cryptoHash(str) {
    return crypto.createHash('md5').update(str).digest('hex');
  }
}

export default ConsistentHash;