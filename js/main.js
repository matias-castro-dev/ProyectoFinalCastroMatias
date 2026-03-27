// Variables globales
let productos = [];
let cupones = [];
let carrito = [];
let nombreCliente = "";

// Cargar datos del JSON al iniciar
function cargarDatos() {
    fetch("data/productos.json")
        .then(function (respuesta) {
            return respuesta.json();
        })
        .then(function (datos) {
            productos = datos.productos;
            cupones = datos.cupones;
            precargarNombre();
        });
}

// Si el usuario ya ingreso antes, precargar su nombre
function precargarNombre() {
    let nombreGuardado = localStorage.getItem("nombreCliente");

    if (nombreGuardado != null) {
        document.getElementById("inputNombre").value = nombreGuardado;
    }
}

// Guardar carrito en localStorage
function guardarCarrito() {
    localStorage.setItem("carrito", JSON.stringify(carrito));
}

// Recuperar carrito de localStorage y ajustar stock
function cargarCarrito() {
    let datos = localStorage.getItem("carrito");

    if (datos != null) {
        carrito = JSON.parse(datos);
    }

    // Descontar del stock los productos que ya estan en el carrito
    carrito.forEach(function (item) {
        let producto = productos.find(function (p) {
            return p.nombre == item.nombre;
        });

        if (producto != null) {
            producto.stock = producto.stock - item.cantidad;
        }
    });
}

// Mostrar notificacion con SweetAlert2
function mostrarMensaje(texto, tipo) {
    Swal.fire({
        text: texto,
        icon: tipo,
        toast: true,
        position: "top-end",
        showConfirmButton: false,
        timer: 2000
    });
}

// Renderizar las tarjetas de productos en el DOM
function mostrarProductos() {
    let contenedor = document.getElementById("productos");
    let html = "";

    productos.forEach(function (producto, i) {
        html = html + '<div class="producto">';
        html = html + '<h3>' + producto.nombre + '</h3>';
        html = html + '<p>$' + producto.precio + '</p>';
        html = html + '<p>Stock: ' + producto.stock + '</p>';

        if (producto.stock > 0) {
            html = html + '<button onclick="agregarAlCarrito(' + i + ')">Agregar</button>';
        } else {
            html = html + '<button disabled>Sin stock</button>';
        }

        html = html + '</div>';
    });

    contenedor.innerHTML = html;
}

// Renderizar el carrito en el DOM
function mostrarCarrito() {
    let contenedor = document.getElementById("carrito");

    if (carrito.length == 0) {
        contenedor.innerHTML = '<p>Tu carrito esta vacio.</p>';
        document.getElementById("checkout").style.display = "none";
        return;
    }

    let html = "";
    let total = 0;

    carrito.forEach(function (item, i) {
        let subtotal = item.subtotal();
        total = total + subtotal;

        html = html + '<div class="item-carrito">';
        html = html + '<span>' + item.nombre + ' x' + item.cantidad + ' - $' + subtotal + '</span>';
        html = html + '<button onclick="sacarDelCarrito(' + i + ')">Sacar</button>';
        html = html + '</div>';
    });

    html = html + '<div class="total">Total: $' + total + '</div>';

    contenedor.innerHTML = html;
    document.getElementById("checkout").style.display = "block";
}

// Crear un item del carrito con su metodo para calcular subtotal
function crearItemCarrito(nombre, precio, cantidad) {
    return {
        nombre: nombre,
        precio: precio,
        cantidad: cantidad,
        subtotal: function () {
            return this.precio * this.cantidad;
        }
    };
}

function agregarAlCarrito(indice) {
    let producto = productos[indice];

    if (producto.stock <= 0) {
        mostrarMensaje("No hay stock de " + producto.nombre, "error");
        return;
    }

    // Buscar si el producto ya esta en el carrito
    let itemExistente = carrito.find(function (item) {
        return item.nombre == producto.nombre;
    });

    if (itemExistente != null) {
        itemExistente.cantidad = itemExistente.cantidad + 1;
    } else {
        let nuevoItem = crearItemCarrito(producto.nombre, producto.precio, 1);
        carrito.push(nuevoItem);
    }

    producto.stock = producto.stock - 1;

    guardarCarrito();
    mostrarProductos();
    mostrarCarrito();
    mostrarMensaje("Se agrego " + producto.nombre + " al carrito", "success");
}

function sacarDelCarrito(indice) {
    let item = carrito[indice];

    // Devolver una unidad al stock
    let producto = productos.find(function (p) {
        return p.nombre == item.nombre;
    });

    if (producto != null) {
        producto.stock = producto.stock + 1;
    }

    item.cantidad = item.cantidad - 1;

    if (item.cantidad == 0) {
        carrito.splice(indice, 1);
    }

    guardarCarrito();
    mostrarProductos();
    mostrarCarrito();
    mostrarMensaje("Se saco una unidad de " + item.nombre, "info");
}

// Buscar el porcentaje de descuento de un cupon
function buscarDescuento(codigo) {
    let cupon = cupones.find(function (c) {
        return c.codigo == codigo;
    });

    if (cupon != null) {
        return cupon.descuento;
    }

    return 0;
}

// Calcular el total sumando los subtotales de cada item
function calcularTotal() {
    let total = 0;

    carrito.forEach(function (item) {
        total = total + item.subtotal();
    });

    return total;
}

function pagar() {
    if (carrito.length == 0) {
        mostrarMensaje("Tu carrito esta vacio", "warning");
        return;
    }

    let total = calcularTotal();
    let codigoCupon = document.getElementById("inputCupon").value;
    let descuento = buscarDescuento(codigoCupon);

    if (codigoCupon != "" && descuento == 0) {
        mostrarMensaje("Cupon no valido", "error");
        return;
    }

    let montoDescuento = total * descuento / 100;
    let totalFinal = total - montoDescuento;

    // Armar el detalle para el ticket
    let detalle = "";

    carrito.forEach(function (item) {
        detalle = detalle + item.nombre + " x" + item.cantidad + " - $" + item.subtotal() + "<br>";
    });

    if (descuento > 0) {
        detalle = detalle + "<hr>";
        detalle = detalle + "Subtotal: $" + total + "<br>";
        detalle = detalle + "Descuento (" + descuento + "%): -$" + montoDescuento + "<br>";
    }

    detalle = detalle + "<hr>";
    detalle = detalle + "<strong>TOTAL: $" + totalFinal + "</strong>";

    // Mostrar confirmacion con SweetAlert2
    Swal.fire({
        title: "Confirmar compra",
        html: detalle,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Pagar",
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#27ae60"
    }).then(function (resultado) {
        if (resultado.isConfirmed) {
            mostrarTicket(totalFinal, descuento, montoDescuento, total);
        }
    });
}

// Generar y mostrar el ticket de compra
function mostrarTicket(totalFinal, descuento, montoDescuento, subtotal) {
    let html = "<h2>Ticket de Compra</h2>";
    html = html + "<p><strong>Cliente:</strong> " + nombreCliente + "</p>";
    html = html + "<hr>";

    carrito.forEach(function (item) {
        html = html + "<p>" + item.nombre + " x" + item.cantidad + " - $" + item.subtotal() + "</p>";
    });

    html = html + "<hr>";

    if (descuento > 0) {
        html = html + "<p>Subtotal: $" + subtotal + "</p>";
        html = html + "<p>Descuento (" + descuento + "%): -$" + montoDescuento + "</p>";
    }

    html = html + "<p><strong>TOTAL: $" + totalFinal + "</strong></p>";

    Swal.fire({
        title: "Gracias por tu compra!",
        html: html,
        icon: "success",
        confirmButtonText: "Volver a comprar",
        confirmButtonColor: "#2c3e50"
    }).then(function () {
        // Limpiar carrito y resetear vista
        carrito = [];
        guardarCarrito();
        document.getElementById("inputCupon").value = "";
        mostrarProductos();
        mostrarCarrito();
    });
}

function salir() {
    Swal.fire({
        title: "Hasta luego, " + nombreCliente + "!",
        text: "Gracias por tu visita.",
        icon: "info",
        confirmButtonColor: "#2c3e50"
    }).then(function () {
        // Volver a la pantalla de bienvenida
        document.getElementById("tienda").style.display = "none";
        document.getElementById("bienvenida").style.display = "block";
    });
}

function ingresar() {
    let input = document.getElementById("inputNombre");
    nombreCliente = input.value;

    if (nombreCliente == "") {
        nombreCliente = "Cliente";
    }

    // Guardar nombre para precargar en la proxima visita
    localStorage.setItem("nombreCliente", nombreCliente);

    document.getElementById("bienvenida").style.display = "none";
    document.getElementById("tienda").style.display = "block";
    document.getElementById("saludo").innerHTML = "Hola, " + nombreCliente + "!";

    cargarCarrito();
    mostrarProductos();
    mostrarCarrito();
}

// Eventos
document.getElementById("btnIngresar").addEventListener("click", ingresar);
document.getElementById("btnPagar").addEventListener("click", pagar);
document.getElementById("btnSalir").addEventListener("click", salir);

document.getElementById("inputNombre").addEventListener("keypress", function (evento) {
    if (evento.key == "Enter") {
        ingresar();
    }
});

// Iniciar carga de datos
cargarDatos();
