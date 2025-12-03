// Event Listeners

let authorLinks = document.querySelectorAll("a");
for (authorLink of authorLinks){
    authorLink.addEventListener("click", getAuthorInfo);
}

async function getAuthorInfo(){

    // launch the modal using JS
var myModal = new bootstrap.Modal(document.getElementById('authorModal'));
 myModal.show();

   //  alert(this.id); // this.id will give the authorId
   let url = `/api/author/${this.id}`;
   let response = await fetch(url);
   let data = await response.json();
   console.log(data);

   let authorInfo = document.querySelector("#authorInfo");
   authorInfo.innerHTML = `<h1> ${data[0].firstName} ${data[0].lastName} </h1>`;
    authorInfo.innerHTML += `<p> ${data[0].biography} </p>`;
    authorInfo.innerHTML += `<p> Born: ${data[0].dob} </p>`;
    authorInfo.innerHTML += `<p> Died: ${data[0].dod} </p>`;
    authorInfo.innerHTML += `<p> Nationality: ${data[0].country} </p>`;
   authorInfo.innerHTML += `<img src='${data[0].portrait}' alt='Author Image' style='max-width: 400px; max-height: 400px; border-radius: 10px; display: block; margin: 10px 0;'><br>`;
}